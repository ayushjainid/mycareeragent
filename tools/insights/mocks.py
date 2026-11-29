#!/usr/bin/env python3
"""Mock-interview score history: log each practice round, see the trend per round type.

    python tools/insights/mocks.py log --type decomposition --score 3 --rubric "structure=3,depth=2,communication=4" \
        --minutes 45 --source "Claude voice" --notes "jumped to solution before clarifying"
    python tools/insights/mocks.py trend [--type decomposition] [--json]

Scores are 1-4 per the rubric in .claude/skills/career-agent/interviews.md (1 no hire, 2 lean no,
3 lean hire, 4 strong hire). History lives in me/interviews/mocks.csv.
"""
from __future__ import annotations

import argparse
import csv
import json
import statistics
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
FIELDS = ["date", "type", "score", "rubric", "minutes", "source", "company", "notes"]
TYPES = ["coding", "practical-coding", "system-design", "decomposition", "behavioral", "customer-scenario", "presentation", "negotiation", "other"]


def log(path: Path, row: dict) -> dict:
    if row["type"] not in TYPES:
        sys.exit(f"type must be one of: {', '.join(TYPES)}")
    s = float(row["score"])
    if not 1 <= s <= 4:
        sys.exit("score is 1-4")
    path.parent.mkdir(parents=True, exist_ok=True)
    new = not path.exists()
    with path.open("a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in FIELDS})
    return row


def trend(rows: list[dict], kind: str | None = None) -> dict:
    out = {}
    for t in sorted({r["type"] for r in rows if not kind or r["type"] == kind}):
        xs = [r for r in rows if r["type"] == t]
        scores = [float(r["score"]) for r in xs]
        last3 = scores[-3:]
        first3 = scores[:3]
        dims: dict[str, list[float]] = {}
        for r in xs:
            for part in filter(None, (r.get("rubric") or "").split(",")):
                k, _, v = part.partition("=")
                try:
                    dims.setdefault(k.strip(), []).append(float(v))
                except ValueError:
                    pass
        weakest = sorted(((k, statistics.mean(v[-3:])) for k, v in dims.items()), key=lambda kv: kv[1])[:2]
        out[t] = {"rounds": len(xs), "latest": scores[-1], "avg_last3": round(statistics.mean(last3), 2),
                  "change_vs_first3": round(statistics.mean(last3) - statistics.mean(first3), 2) if len(xs) >= 4 else None,
                  "ready": len(xs) >= 3 and statistics.mean(last3) >= 3.0,
                  "weakest": [{"dimension": k, "avg_last3": round(v, 2)} for k, v in weakest],
                  "last": xs[-1]["date"]}
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file", default=str(me_dir() / "interviews" / "mocks.csv"))
    sub = ap.add_subparsers(dest="cmd", required=True)
    lg = sub.add_parser("log")
    for f in ("type", "score"):
        lg.add_argument(f"--{f}", required=True)
    for f in ("rubric", "minutes", "source", "company", "notes", "date"):
        lg.add_argument(f"--{f}", default="")
    tr = sub.add_parser("trend"); tr.add_argument("--type"); tr.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    path = Path(a.file)
    if a.cmd == "log":
        row = {k: getattr(a, k) for k in FIELDS if hasattr(a, k)}
        row["date"] = a.date or date.today().isoformat()
        print(json.dumps(log(path, row)))
        return 0
    rows = list(csv.DictReader(path.open(newline="", encoding="utf-8"))) if path.exists() else []
    t = trend(rows, a.type)
    if a.json or not t:
        print(json.dumps(t, indent=1))
    else:
        print(f"{'Round type':<20}{'Rounds':>7}{'Latest':>8}{'Last 3':>8}{'Change':>8}  Ready  Weakest")
        for k, v in t.items():
            ch = "–" if v["change_vs_first3"] is None else f"{v['change_vs_first3']:+.2f}"
            print(f"{k:<20}{v['rounds']:>7}{v['latest']:>8.1f}{v['avg_last3']:>8.2f}{ch:>8}  {'yes' if v['ready'] else 'no ':<5}  "
                  + ", ".join(f"{w['dimension']} {w['avg_last3']}" for w in v["weakest"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
