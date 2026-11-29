#!/usr/bin/env python3
"""Public footprint: an ideas → drafts → published pipeline for posts, write-ups and talks.

    python tools/insights/footprint.py add --title "What I learned shipping a GenAI tool to 500 users" --kind post [--from deck-generator]
    python tools/insights/footprint.py status
    python tools/insights/footprint.py publish <id> --url https://… [--date 2026-12-03]
    python tools/insights/footprint.py check <draft.md>       flags confidential or unsupported content before you post

me/footprint.yaml holds the pipeline. Drafts live in me/footprint/<id>.md. You publish; the agent never
posts. `check` looks for things that shouldn't leave your employer (internal names, revenue, unreleased
plans, customer names) and numbers that aren't in your CV or profile.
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

KINDS = ["post", "article", "talk", "repo", "thread"]
RISKY = [
    (r"\b(internal|confidential|proprietary|nda|under embargo|not yet (announced|public)|roadmap|unreleased|upcoming launch)\b", "may describe non-public or internal information"),
    (r"\b(revenue|margin|profit|arr|bookings|headcount|layoffs?)\b", "mentions business figures your employer may not publish"),
    (r"\b(customer|client|partner)\s+(?:named|called)?\s*[A-Z][\w&]+", "may name a customer or partner"),
    (r"\b(api[_ -]?key|password|token|secret)\b", "mentions credentials"),
    (r"https?://[\w.-]*(internal|corp|intranet|jira|confluence|sharepoint)[\w./-]*", "links to an internal system"),
]


def load(me: Path) -> dict:
    p = me / "footprint.yaml"
    return (yaml.safe_load(p.read_text()) or {}) if p.exists() else {"cadence_per_week": 1, "posts": []}


def save(me: Path, d: dict) -> None:
    (me / "footprint.yaml").write_text(yaml.safe_dump(d, sort_keys=False, allow_unicode=True))


def check(text: str, facts: str, employer_terms: list[str]) -> list[str]:
    issues = []
    low = text.lower()
    for pat, why in RISKY:
        for m in re.finditer(pat, text, re.I):
            issues.append(f"'{m.group(0)}' {why}")
    for t in employer_terms:
        if t and t.lower() in low:
            issues.append(f"'{t}' is on your list of internal names: check it's public before posting")
    facts_n = facts.replace(",", "")
    for m in re.finditer(r"\b\d[\d,.]*\s*(%|k|K|M|x|\+)?", text):
        core = re.sub(r"[^\d.]", "", m.group(0))
        if len(core.replace(".", "")) >= 2 and core not in facts_n:
            issues.append(f"'{m.group(0).strip()}' isn't in your CV or profile: confirm it's true and shareable")
    return issues


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    ad = sub.add_parser("add"); ad.add_argument("--title", required=True); ad.add_argument("--kind", default="post", choices=KINDS); ad.add_argument("--from", dest="src")
    sub.add_parser("status")
    pb = sub.add_parser("publish"); pb.add_argument("id"); pb.add_argument("--url", required=True); pb.add_argument("--date")
    ck = sub.add_parser("check"); ck.add_argument("draft", type=Path)
    a = ap.parse_args(argv)
    d = load(a.me)
    posts = d.setdefault("posts", [])
    if a.cmd == "add":
        pid = re.sub(r"[^a-z0-9]+", "-", a.title.lower()).strip("-")[:48]
        posts.append({"id": pid, "title": a.title, "kind": a.kind, "status": "idea", "from": a.src or "", "date": "", "url": ""})
        save(a.me, d)
        (a.me / "footprint").mkdir(parents=True, exist_ok=True)
        print(f"{pid}: idea saved; draft in me/footprint/{pid}.md when ready")
    elif a.cmd == "publish":
        p = next((x for x in posts if x["id"] == a.id), None)
        if not p:
            sys.exit(f"no item {a.id}")
        p.update(status="published", url=a.url, date=a.date or date.today().isoformat())
        save(a.me, d)
        print(f"{a.id}: published {p['date']}")
    elif a.cmd == "check":
        facts = "".join(p.read_text() for p in (a.me / "cv.yaml", a.me / "profile.md") if p.exists())
        issues = check(a.draft.read_text(), facts, d.get("internal_terms") or [])
        print("\n".join(f"- {i}" for i in issues) if issues else "No issues found. Still read it once as your employer's comms team would.")
        return 1 if issues else 0
    else:
        for s in ("idea", "drafting", "ready", "published"):
            xs = [p for p in posts if p.get("status") == s]
            if xs:
                print(f"{s} ({len(xs)}): " + "; ".join(p["title"] + (f" [{p['date']}]" if p.get("date") else "") for p in xs))
        pub = sorted((p["date"] for p in posts if p.get("status") == "published" and p.get("date")), reverse=True)
        print(f"Cadence goal: {d.get('cadence_per_week', 1)}/week. Last published: {pub[0] if pub else 'never'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
