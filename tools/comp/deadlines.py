#!/usr/bin/env python3
"""Offer deadlines in one place, with an extension-request draft when one is close.

    python tools/comp/deadlines.py [--within 7] [--today 2026-12-13] [--json]
    python tools/comp/deadlines.py draft "<company>"     a short, honest extension request to edit and send

Reads me/offers.yaml (`offers[].deadline`, `offers[].status`: open | accepted | declined | expired) and the
offer-timing estimates (/timing) for processes that could still produce an offer before the deadline.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
sys.path.insert(0, str(ROOT / "tools" / "insights"))
from common.paths import me_dir  # noqa: E402


def _d(x) -> date | None:
    try:
        return date.fromisoformat(str(x)[:10]) if x else None
    except ValueError:
        return None


def deadlines(me: Path, today: date) -> list[dict]:
    p = me / "offers.yaml"
    offers = ((yaml.safe_load(p.read_text()) or {}).get("offers") or []) if p.exists() else []
    out = []
    for o in offers:
        dl = _d(o.get("deadline"))
        if not dl or (o.get("status") or "open") != "open":
            continue
        days = (dl - today).days
        out.append({"company": o.get("company"), "title": o.get("title"), "deadline": dl.isoformat(), "days_left": days,
                    "urgency": "passed" if days < 0 else "today" if days == 0 else "urgent" if days <= 3 else "soon" if days <= 7 else "ok"})
    return sorted(out, key=lambda x: x["days_left"])


def pending_offers(me: Path, before: date, today: date) -> list[dict]:
    """Processes the timing planner expects to produce an offer by `before` (so an extension is worth asking for)."""
    try:
        import timing
        import tracker
        csv = me / "state" / "applications.csv"
        rows, events = tracker.read(csv), tracker.read_events(csv)
        est = timing.estimate(rows, events, timing.learn(events), today)
        return [{"company": e["company"], "expected_offer": e["expected_offer"], "stage": e["status"]} for e in est
                if e["status"] in ("Recruiter screen", "Interviewing") and _d(e["expected_offer"]) and _d(e["expected_offer"]) <= before]
    except Exception:  # noqa: BLE001
        return []


def draft(company: str, deadline: str, others: list[dict], days: int = 7) -> str:
    mention = ("I'm in final stages with another company and expect to hear in the next week or two, and I want to give "
               "your offer the full consideration it deserves." if others else
               "I want to give your offer the full consideration it deserves and make a decision I'll stand behind.")
    return (f"Hi <recruiter>,\n\nThank you again for the offer — I'm genuinely excited about the role at {company}. {mention} "
            f"Would it be possible to extend the deadline from {deadline} by {days} days? If that's hard, I'd value a quick call "
            f"to understand what's flexible.\n\nThanks,\n<your name>")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--today")
    sub = ap.add_subparsers(dest="cmd")
    ls = sub.add_parser("list"); ls.add_argument("--within", type=int, default=30); ls.add_argument("--json", action="store_true")
    dr = sub.add_parser("draft"); dr.add_argument("company"); dr.add_argument("--days", type=int, default=7)
    a = ap.parse_args(argv)
    today = _d(a.today) or date.today()
    dls = deadlines(a.me, today)
    if a.cmd == "draft":
        o = next((x for x in dls if (x["company"] or "").lower() == a.company.lower()), None)
        if not o:
            sys.exit(f"no open offer with a deadline for {a.company}")
        others = pending_offers(a.me, _d(o["deadline"]) + __import__("datetime").timedelta(days=21), today)
        print(draft(o["company"], o["deadline"], [x for x in others if x["company"] != o["company"]], a.days))
        return 0
    within = getattr(a, "within", 30)
    dls = [x for x in dls if x["days_left"] <= within]
    if getattr(a, "json", False):
        print(json.dumps(dls, indent=1))
        return 0
    if not dls:
        print("No open offer deadlines.")
    for x in dls:
        print(f"{x['company']}: {x['deadline']} ({x['days_left']} days, {x['urgency']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
