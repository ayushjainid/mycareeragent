#!/usr/bin/env python3
"""Reusable answers library: your best answers to the free-text questions applications keep asking
("Why this company?", "Describe a project you led"), saved and reused with edits.

    python tools/insights/answers_lib.py find "Tell us about a technical project you're proud of"
    python tools/insights/answers_lib.py add --question "…" --file answer.md [--tags project,leadership]
    python tools/insights/answers_lib.py used <id> --key acme__fde
    python tools/insights/answers_lib.py list

Stored in me/answers-library.yaml. Sensitive questions (work authorization, sponsorship, salary,
demographics and the rest) are refused here: those answers come only from me/answers.md, word for word.
"""
from __future__ import annotations

import argparse
import re
import sys
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

SENSITIVE = re.compile(r"\b(authori[sz]ed|authori[sz]ation|sponsor\w*|visa|h-?1b|green card|citizen\w*|salary|compensation|pay expectations?|desired pay|notice period|"
                       r"start date|relocat\w+|gender|race|ethnic\w*|disabilit\w*|veteran|criminal|convict\w*|background check|references?|pronouns|age|date of birth|sexual orientation)\b", re.I)
STOP = set("a an the and or of to in for on with your you what how would why tell us me about describe please our this that at is are do did".split())


def load(me: Path) -> dict:
    p = me / "answers-library.yaml"
    return (yaml.safe_load(p.read_text()) or {}) if p.exists() else {"answers": []}


def save(me: Path, d: dict) -> None:
    (me / "answers-library.yaml").write_text(yaml.safe_dump(d, sort_keys=False, allow_unicode=True, width=110))


def sensitive(q: str) -> bool:
    return bool(SENSITIVE.search(q))


def tok(s: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP and len(w) > 2}


def find(d: dict, q: str, n: int = 3) -> list[dict]:
    qt = tok(q)
    scored = []
    for a in d.get("answers") or []:
        at = tok(a["question"]) | set(a.get("tags") or [])
        s = len(qt & at) / max(1, len(qt | tok(a["question"])))
        if s > 0:
            scored.append((s, a))
    return [{**a, "match": round(s, 2)} for s, a in sorted(scored, key=lambda x: -x[0])[:n]]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    fd = sub.add_parser("find"); fd.add_argument("question")
    ad = sub.add_parser("add"); ad.add_argument("--question", required=True); ad.add_argument("--file", type=Path, required=True); ad.add_argument("--tags", default="")
    us = sub.add_parser("used"); us.add_argument("id"); us.add_argument("--key", required=True)
    sub.add_parser("list")
    a = ap.parse_args(argv)
    d = load(a.me)
    q = getattr(a, "question", None)
    if q and sensitive(q):
        print("Sensitive question: answer it only from me/answers.md, word for word (CLAUDE.md rule 2). Not stored here.")
        return 2
    if a.cmd == "find":
        hits = find(d, q)
        if not hits:
            print("No saved answer is close. Draft one from cv.yaml and stories.yaml, then save it with `add`.")
        for h in hits:
            print(f"[{h['id']}] match {h['match']} · used {len(h.get('used') or [])}x · {h['question']}\n{h['text'][:400]}{'…' if len(h['text']) > 400 else ''}\n")
        return 0
    if a.cmd == "add":
        aid = re.sub(r"[^a-z0-9]+", "-", a.question.lower()).strip("-")[:40]
        d.setdefault("answers", [])
        d["answers"] = [x for x in d["answers"] if x["id"] != aid]
        d["answers"].append({"id": aid, "question": a.question, "tags": [t.strip() for t in a.tags.split(",") if t.strip()], "text": a.file.read_text().strip(),
                             "updated": date.today().isoformat(), "used": []})
        save(a.me, d)
        print(aid)
        return 0
    if a.cmd == "used":
        x = next((x for x in d.get("answers") or [] if x["id"] == a.id), None)
        if not x:
            sys.exit(f"no answer {a.id}")
        x.setdefault("used", []).append({"key": a.key, "date": date.today().isoformat()})
        save(a.me, d)
        print(f"{a.id}: used {len(x['used'])}x")
        return 0
    for x in d.get("answers") or []:
        print(f"{x['id']:<42} used {len(x.get('used') or [])}x  updated {x.get('updated', '')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
