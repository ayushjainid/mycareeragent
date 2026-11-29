#!/usr/bin/env python3
"""The weekly plan: what to do this week, from your pipeline, deadlines and prep goals.

    python tools/insights/plan.py [--today 2026-11-30] [--json]

Reads the tracker (and its events), referral asks, mock and practice history, the watchlist alerts and
me/config.yaml → goals (defaults: 8 applications, 3 mocks, 2 practice problems, 2 referral asks a week).
Prints a short plan, most urgent first: deadlines, follow-ups, interviews to prep, applications to send
(strongest shortlisted first, staged with the offer-timing planner), referral nudges, then practice.
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import date, timedelta
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common.paths import me_dir  # noqa: E402
import asks as asks_mod  # noqa: E402
import timing  # noqa: E402
import tracker  # noqa: E402

DEFAULT_GOALS = {"applications": 8, "mocks": 3, "practice": 2, "referral_asks": 2, "posts": 1}
CLOSED = {"Rejected", "Withdrawn", "Accepted", "No response"}


def _csv(p: Path) -> list[dict]:
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def _d(s) -> date | None:
    try:
        return date.fromisoformat(str(s)[:10])
    except ValueError:
        return None


def build(me: Path, today: date) -> dict:
    cfg = yaml.safe_load((me / "config.yaml").read_text()) if (me / "config.yaml").exists() else {}
    goals = {**DEFAULT_GOALS, **((cfg or {}).get("goals") or {})}
    week_end = today + timedelta(days=6 - today.weekday()) if today.weekday() < 6 else today + timedelta(days=6)
    last_week = today - timedelta(days=7)
    app_csv = me / "state" / "applications.csv"
    rows = tracker.read(app_csv)
    events = tracker.read_events(app_csv)
    items: list[dict] = []

    for r in rows:
        nd = _d(r.get("Next action date"))
        if r["Status"] in CLOSED or not nd or nd > week_end:
            continue
        kind = "interview" if r["Status"] in ("Recruiter screen", "Interviewing") else "offer" if r["Status"] == "Offer" else "follow-up"
        items.append({"when": nd.isoformat(), "priority": 0 if nd <= today else 1 if kind in ("interview", "offer") else 2,
                      "do": f"{r['Company']} — {r['Role']}: {r.get('Next action') or 'next step'}", "kind": kind,
                      "hint": "/interview then /dayof" if kind == "interview" else "/offer" if kind == "offer" else "/followup"})

    sent = sum(1 for e in events if e["to"] == "Applied" and (_d(e["date"]) or date.min) >= last_week)
    short = sorted((r for r in rows if r["Status"] in ("Shortlisted", "Drafting")), key=lambda r: -int(float(r.get("Fit") or 0)))
    need = max(0, goals["applications"] - sent)
    for r in short[:need]:
        items.append({"when": week_end.isoformat(), "priority": 3, "do": f"Apply: {r['Company']} — {r['Role']} (fit {r.get('Fit') or '?'})", "kind": "apply", "hint": "/apply"})
    if len(short) < need:
        items.append({"when": today.isoformat(), "priority": 3, "do": f"Shortlist is {len(short)}, {need} more applications to go this week: run /scout and /rank, check /watch alerts", "kind": "apply", "hint": "/scout"})

    try:
        t = timing.plan(rows, events, today)
        listed = {x["do"].split(" — ")[0] for x in items}
        for x in t["actions"]:
            if x["action"] == "chase" and x["company"] in listed:
                continue  # already on the list as a follow-up
            if x["action"] in ("slow down", "speed up", "chase"):
                items.append({"when": today.isoformat(), "priority": 2, "do": f"{x['action'].capitalize()}: {x['company']} — {x['why']}", "kind": "timing", "hint": "/timing"})
    except Exception:  # noqa: BLE001
        pass

    asks = asks_mod.load(me / "network" / "asks.csv")
    for x in asks_mod.due(asks, today):
        items.append({"when": today.isoformat(), "priority": 2, "do": f"Referral: {x['contact']} at {x['company']} — {x['action']}", "kind": "referral", "hint": "/asks"})
    asked_week = sum(1 for x in asks if (_d(x["date"]) or date.min) >= last_week)

    mocks = [m for m in _csv(me / "interviews" / "mocks.csv") if (_d(m.get("date")) or date.min) >= last_week]
    practice = [p for p in _csv(me / "interviews" / "practice.csv") if (_d(p.get("date")) or date.min) >= last_week]
    if len(mocks) < goals["mocks"]:
        items.append({"when": week_end.isoformat(), "priority": 4, "do": f"{goals['mocks'] - len(mocks)} mock round(s): start with your weakest type", "kind": "prep", "hint": "/mock"})
    if len(practice) < goals["practice"]:
        items.append({"when": week_end.isoformat(), "priority": 4, "do": f"{goals['practice'] - len(practice)} timed practice problem(s)", "kind": "prep", "hint": "/practice"})
    if asked_week < goals["referral_asks"]:
        items.append({"when": week_end.isoformat(), "priority": 3, "do": f"{goals['referral_asks'] - asked_week} referral ask(s) for top shortlisted roles", "kind": "referral", "hint": "/referrals match"})
    fp = yaml.safe_load((me / "footprint.yaml").read_text()) if (me / "footprint.yaml").exists() else None
    if fp is not None:
        published = [p for p in fp.get("posts") or [] if p.get("status") == "published" and (_d(p.get("date")) or date.min) >= last_week]
        if len(published) < goals["posts"]:
            items.append({"when": week_end.isoformat(), "priority": 5, "do": "Publish one post: pick the readiest item in the pipeline", "kind": "footprint", "hint": "/footprint"})
    items.sort(key=lambda x: (x["priority"], x["when"]))
    return {"week_of": today.isoformat(), "goals": goals, "last_7_days": {"applications": sent, "mocks": len(mocks), "practice": len(practice), "referral_asks": asked_week}, "items": items}


def markdown(p: dict) -> str:
    l7 = p["last_7_days"]
    g = p["goals"]
    out = [f"**Week of {p['week_of']}** · last 7 days: {l7['applications']}/{g['applications']} applications, {l7['mocks']}/{g['mocks']} mocks, "
           f"{l7['practice']}/{g['practice']} practice, {l7['referral_asks']}/{g['referral_asks']} referral asks", ""]
    for i, x in enumerate(p["items"][:15], 1):
        out.append(f"{i}. {x['do']}  _({x['hint']}{(', overdue since ' if x['when'] < p['week_of'] else ', by ') + x['when'] if x['kind'] in ('follow-up', 'interview', 'offer') else ''})_")
    return "\n".join(out)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    p = build(a.me, _d(a.today) or date.today())
    print(json.dumps(p, indent=1) if a.json else markdown(p))
    return 0


if __name__ == "__main__":
    sys.exit(main())
