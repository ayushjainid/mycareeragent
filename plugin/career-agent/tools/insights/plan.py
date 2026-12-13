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
    try:
        sys.path.insert(0, str(ROOT / "tools" / "comp"))
        import deadlines as dl_mod
        for x in dl_mod.deadlines(me, today):
            if x["days_left"] <= 7:
                items.append({"when": x["deadline"], "priority": 0 if x["days_left"] <= 3 else 1, "do": f"{x['company']} — offer deadline {x['deadline']} ({x['days_left']} days)",
                              "kind": "offer", "hint": "/offer, /switch, /negotiate"})
    except Exception:  # noqa: BLE001
        pass
    rw = me / "state" / "replywatch-latest.json"
    if rw.exists():
        for w in (json.loads(rw.read_text()).get("waiting") or [])[:5]:
            items.append({"when": today.isoformat(), "priority": 0 if w.get("priority") == "high" else 1, "do": f"Reply to {w['from']}: {w.get('subject') or ''} ({w['hours_waiting']}h)",
                          "kind": "reply", "hint": "/replies"})
    try:
        import references as refs_mod
        for x in refs_mod.due(me, today):
            if x["ref"]:
                items.append({"when": today.isoformat(), "priority": 2, "do": f"Brief {x['name']} for {x['company']} ({x['status']})", "kind": "references", "hint": "/references"})
    except Exception:  # noqa: BLE001
        pass
    try:
        import events as ev_mod
        for e in ev_mod.upcoming(me, 7, today)[:2]:
            if e.get("status") != "skip":
                items.append({"when": e["date"], "priority": 4, "do": f"Event: {e['title']} ({e['date']})", "kind": "networking", "hint": "/events"})
    except Exception:  # noqa: BLE001
        pass
    items.sort(key=lambda x: (x["priority"], x["when"]))
    return {"week_of": today.isoformat(), "goals": goals, "last_7_days": {"applications": sent, "mocks": len(mocks), "practice": len(practice), "referral_asks": asked_week}, "items": items}


def markdown(p: dict) -> str:
    l7 = p["last_7_days"]
    g = p["goals"]
    out = [f"**Week of {p['week_of']}** · last 7 days: {l7['applications']}/{g['applications']} applications, {l7['mocks']}/{g['mocks']} mocks, "
           f"{l7['practice']}/{g['practice']} practice, {l7['referral_asks']}/{g['referral_asks']} referral asks", ""]
    for i, x in enumerate(p["items"][:15], 1):
        out.append(f"{i}. {x['do']}  _({x['hint']}{(', overdue since ' if x['when'] < p['week_of'] else ', by ') + x['when'] if x['kind'] in ('follow-up', 'interview') else ''})_")
    return "\n".join(out)


def snapshot(me: Path, p: dict) -> Path:
    """Keep the week's plan so next week's retro can compare plan with what happened."""
    d = me / "state" / "plans"
    d.mkdir(parents=True, exist_ok=True)
    out = d / f"{p['week_of']}.json"
    out.write_text(json.dumps(p, indent=1))
    return out


def retro(me: Path, today: date) -> dict:
    """Last week: planned vs done, what slipped, and whether the weekly goals fit."""
    plans = sorted((me / "state" / "plans").glob("*.json")) if (me / "state" / "plans").exists() else []
    prev = [x for x in plans if _d(x.stem) and _d(x.stem) <= today - timedelta(days=6)]
    if not prev:
        return {"note": "No plan from last week to compare with yet: /plan saves one each time it runs."}
    last = json.loads(prev[-1].read_text())
    start = _d(last["week_of"])
    end = start + timedelta(days=7)
    events = tracker.read_events(me / "state" / "applications.csv")
    in_week = [e for e in events if start <= (_d(e["date"]) or date.min) < end]
    touched = {e["key"] for e in in_week}
    rows = {r["Key"]: r for r in tracker.read(me / "state" / "applications.csv")}
    done = {"applications": sum(1 for e in in_week if e["to"] == "Applied"),
            "mocks": sum(1 for m in _csv(me / "interviews" / "mocks.csv") if start <= (_d(m.get("date")) or date.min) < end),
            "practice": sum(1 for x in _csv(me / "interviews" / "practice.csv") if start <= (_d(x.get("date")) or date.min) < end),
            "referral_asks": sum(1 for x in asks_mod.load(me / "network" / "asks.csv") if start <= (_d(x["date"]) or date.min) < end)}
    goals = last["goals"]
    slipped = []
    for it in last["items"]:
        if it["kind"] == "apply" and it["do"].startswith("Apply: "):
            company = it["do"][7:].split(" — ")[0]
            if not any(rows.get(k, {}).get("Company") == company and rows[k].get("Applied on") for k in rows):
                slipped.append(it["do"])
        elif it["kind"] in ("follow-up", "interview", "offer"):
            company = it["do"].split(" — ")[0]
            if not any(rows.get(k, {}).get("Company") == company for k in touched):
                slipped.append(it["do"])
    suggest = {}
    for k, g in goals.items():
        if k in done and g:
            if done[k] >= g * 1.5:
                suggest[k] = g + max(1, round(g * 0.25))
            elif done[k] <= g * 0.4:
                suggest[k] = max(1, round(g * 0.75))
    return {"week_of": last["week_of"], "goals": goals, "done": done, "slipped": slipped[:10], "suggest_goals": suggest}


def retro_markdown(r: dict) -> str:
    if "note" in r:
        return r["note"]
    lines = [f"**Week of {r['week_of']}**: " + ", ".join(f"{k.replace('_', ' ')} {r['done'][k]}/{r['goals'].get(k, '?')}" for k in r["done"])]
    if r["slipped"]:
        lines.append("Slipped: " + "; ".join(r["slipped"]))
    if r["suggest_goals"]:
        lines.append("Goal check: " + ", ".join(f"{k.replace('_', ' ')} {r['goals'][k]} → {v}" for k, v in r["suggest_goals"].items())
                     + " (change in me/config.yaml → goals if that fits)")
    return "\n".join(lines)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--retro", action="store_true", help="last week's plan vs what happened, and a goal check")
    a = ap.parse_args(argv)
    today = _d(a.today) or date.today()
    if a.retro:
        r = retro(a.me, today)
        print(json.dumps(r, indent=1) if a.json else retro_markdown(r))
        return 0
    p = build(a.me, today)
    snapshot(a.me, p)
    print(json.dumps(p, indent=1) if a.json else markdown(p))
    return 0


if __name__ == "__main__":
    sys.exit(main())
