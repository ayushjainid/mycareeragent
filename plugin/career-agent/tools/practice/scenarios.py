#!/usr/bin/env python3
"""Customer-scenario and decomposition mock library (data/scenarios/*.yaml, plus me/scenarios/*.yaml).

    python tools/practice/scenarios.py list [--round decomposition|customer-scenario|system-design] [--domain retail]
    python tools/practice/scenarios.py show <id> --as candidate       the brief only (what you'd see in the room)
    python tools/practice/scenarios.py show <id> --as interviewer     persona, hidden facts, pushback, signals (for Claude)
    python tools/practice/scenarios.py next [--round …]               the scenario you've practised least (from me/interviews/mocks.csv)

/mock runs them: Claude plays the persona, reveals each hidden fact only when you ask the matching
question, uses the pushback lines, then scores you on the rubric.
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

ROUNDS = ("decomposition", "customer-scenario", "system-design")
REQUIRED = {"id", "title", "round", "minutes", "brief", "persona", "hidden_facts", "pushback", "good_signals", "red_flags", "rubric"}


def load(me: Path) -> list[dict]:
    out = []
    for d in (ROOT / "data" / "scenarios", me / "scenarios"):
        if d.exists():
            for p in sorted(d.glob("*.yaml")):
                s = yaml.safe_load(p.read_text())
                s["_file"] = str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p)
                out.append(s)
    return out


def validate(s: dict) -> list[str]:
    missing = REQUIRED - set(s)
    errs = [f"{s.get('id', '?')}: missing {sorted(missing)}"] if missing else []
    for f in s.get("hidden_facts") or []:
        if not {"fact", "reveal_when"} <= set(f):
            errs.append(f"{s.get('id')}: hidden fact needs fact and reveal_when")
    if s.get("round") not in ROUNDS:
        errs.append(f"{s.get('id')}: round must be one of {', '.join(ROUNDS)}")
    return errs


def practised(me: Path) -> dict[str, int]:
    p = me / "interviews" / "mocks.csv"
    n: dict[str, int] = {}
    if p.exists():
        for r in csv.DictReader(p.open(newline="", encoding="utf-8")):
            sid = (r.get("notes") or "").split("scenario:", 1)[-1].split()[0] if "scenario:" in (r.get("notes") or "") else None
            if sid:
                n[sid] = n.get(sid, 0) + 1
    return n


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    ls = sub.add_parser("list"); ls.add_argument("--round"); ls.add_argument("--domain")
    sh = sub.add_parser("show"); sh.add_argument("id"); sh.add_argument("--as", dest="role", choices=["candidate", "interviewer"], default="candidate")
    nx = sub.add_parser("next"); nx.add_argument("--round")
    sub.add_parser("validate")
    a = ap.parse_args(argv)
    items = load(a.me)
    if a.cmd == "validate":
        errs = [e for s in items for e in validate(s)]
        print("\n".join(errs) or f"{len(items)} scenarios ok")
        return 1 if errs else 0
    if a.cmd == "list":
        for s in items:
            if (not a.round or s["round"] == a.round) and (not a.domain or a.domain.lower() in s.get("domain", "").lower()):
                print(f"{s['id']:<22} {s['round']:<18} {s['minutes']:>3} min  {s['title']}")
        return 0
    if a.cmd == "next":
        n = practised(a.me)
        pool = [s for s in items if not a.round or s["round"] == a.round]
        if not pool:
            sys.exit(f"no scenarios for round {a.round!r}; rounds: {', '.join(sorted({x['round'] for x in items}))}")
        s = min(pool, key=lambda x: (n.get(x["id"], 0), x["id"]))
        print(f"{s['id']} (practised {n.get(s['id'], 0)}×): {s['title']}")
        return 0
    s = next((x for x in items if x["id"] == a.id), None)
    if not s:
        sys.exit(f"no scenario {a.id!r}")
    print(f"# {s['title']}  ({s['round']}, {s['minutes']} min)\n\n{s['brief'].strip()}")
    if a.role == "interviewer":
        print(f"\n## You play\n{s['persona'].strip()}\n\n## Hidden facts (reveal only when asked)")
        for f in s["hidden_facts"]:
            print(f"- {f['fact']}  [when: {f['reveal_when']}]")
        print("\n## Pushback to use\n" + "\n".join(f"- {x}" for x in s["pushback"]))
        print("\n## Good signals\n" + "\n".join(f"- {x}" for x in s["good_signals"]))
        print("\n## Red flags\n" + "\n".join(f"- {x}" for x in s["red_flags"]))
        print(f"\n## Score on\n{', '.join(s['rubric'])} (1-4 each; see .claude/skills/career-agent/interviews.md)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
