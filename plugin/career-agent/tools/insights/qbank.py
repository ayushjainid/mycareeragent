#!/usr/bin/env python3
"""Question bank from your own interviews: every question you're asked, by company and round, so the
questions that keep coming back show you what to drill.

    python tools/insights/qbank.py add --company Acme --round system-design --q "Design a RAG system for…" [--went well|ok|badly] [--key acme__fde]
    python tools/insights/qbank.py repeats [--min 2]     questions (or close variants) asked at 2+ companies
    python tools/insights/qbank.py drill [--n 5]        what to practise next: repeats you answered badly first
    python tools/insights/qbank.py list [--company Acme] [--round behavioral]

Stored in me/interviews/questions.csv. /debrief adds to it. Your own interviews only: don't add questions
you agreed to keep confidential.
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

FIELDS = ["date", "company", "round", "question", "went", "key"]
STOP = set("a an the and or of to in for on with your you what how would why tell me about describe walk through design is are do does did can could".split())


def path(me: Path) -> Path:
    return me / "interviews" / "questions.csv"


def load(me: Path) -> list[dict]:
    p = path(me)
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def add(me: Path, row: dict) -> None:
    p = path(me)
    p.parent.mkdir(parents=True, exist_ok=True)
    new = not p.exists()
    with p.open("a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in FIELDS})


def tokens(q: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", q.lower()) if w not in STOP and len(w) > 2}


def similar(a: str, b: str) -> float:
    x, y = tokens(a), tokens(b)
    return len(x & y) / max(1, len(x | y))


def clusters(rows: list[dict], threshold: float = 0.45) -> list[list[dict]]:
    groups: list[list[dict]] = []
    for r in rows:
        for g in groups:
            if similar(r["question"], g[0]["question"]) >= threshold and r.get("round") == g[0].get("round"):
                g.append(r)
                break
        else:
            groups.append([r])
    return groups


def repeats(rows: list[dict], minimum: int = 2) -> list[dict]:
    out = []
    for g in clusters(rows):
        cos = sorted({r["company"] for r in g})
        if len(cos) >= minimum:
            out.append({"question": g[0]["question"], "round": g[0]["round"], "companies": cos, "times": len(g),
                        "went_badly": sum(1 for r in g if r.get("went") == "badly")})
    return sorted(out, key=lambda x: (-len(x["companies"]), -x["went_badly"]))


def drill(rows: list[dict], n: int = 5) -> list[dict]:
    groups = clusters(rows)
    scored = []
    for g in groups:
        bad = sum(1 for r in g if r.get("went") == "badly")
        ok = sum(1 for r in g if r.get("went") == "ok")
        cos = len({r["company"] for r in g})
        scored.append((cos * 2 + bad * 3 + ok, {"question": g[0]["question"], "round": g[0]["round"], "companies": cos, "went_badly": bad}))
    return [x for _, x in sorted(scored, key=lambda t: -t[0])][:n]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    ad = sub.add_parser("add"); ad.add_argument("--company", required=True); ad.add_argument("--round", required=True); ad.add_argument("--q", required=True)
    ad.add_argument("--went", choices=["well", "ok", "badly", ""], default=""); ad.add_argument("--key", default=""); ad.add_argument("--date", default=date.today().isoformat())
    rp = sub.add_parser("repeats"); rp.add_argument("--min", type=int, default=2)
    dr = sub.add_parser("drill"); dr.add_argument("--n", type=int, default=5)
    ls = sub.add_parser("list"); ls.add_argument("--company"); ls.add_argument("--round")
    a = ap.parse_args(argv)
    if a.cmd == "add":
        add(a.me, {"date": a.date, "company": a.company, "round": a.round, "question": a.q, "went": a.went, "key": a.key})
        print("added")
        return 0
    rows = load(a.me)
    if a.cmd == "repeats":
        for r in repeats(rows, a.min):
            print(f"[{r['round']}] asked at {len(r['companies'])} ({', '.join(r['companies'])}){', went badly ' + str(r['went_badly']) + 'x' if r['went_badly'] else ''}: {r['question']}")
        return 0
    if a.cmd == "drill":
        for r in drill(rows, a.n):
            print(f"[{r['round']}] {r['question']}  (companies {r['companies']}, badly {r['went_badly']})")
        return 0
    for r in rows:
        if (not a.company or r["company"].lower() == a.company.lower()) and (not a.round or r["round"] == a.round):
            print(f"{r['date']} {r['company']:<16} {r['round']:<16} {r['went'] or '-':<6} {r['question']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
