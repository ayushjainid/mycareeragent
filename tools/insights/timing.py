#!/usr/bin/env python3
"""Offer timing: when each live process should reach an offer, and how to line them up.

    python tools/insights/timing.py window                         expected offer date for every live process
    python tools/insights/timing.py plan --target databricks__sa   stage the rest so offers land near the target's
    python tools/insights/timing.py plan --by 2027-02-15           ... or near a date you choose

Stage durations come from your own history (me/state/events.csv) once two or more processes have passed a
stage; until then, defaults (12 days to a screen, 10 from screen to interviews, 14 from interviews to an
offer). Every estimate says which it used. Offers that land within ~3 weeks of each other give you choice
and leverage; this shows what to apply to now, what to slow down and what to speed up.
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

DEFAULTS = {"to_screen": 12, "screen_to_interview": 10, "interview_to_offer": 14}
STAGES = [("Applied", "Recruiter screen", "to_screen"), ("Recruiter screen", "Interviewing", "screen_to_interview"), ("Interviewing", "Offer", "interview_to_offer")]
LIVE = {"Applied", "Recruiter screen", "Interviewing"}
WINDOW_DAYS = 21


def _d(s) -> date | None:
    try:
        return date.fromisoformat(str(s)[:10])
    except ValueError:
        return None


def reached(events: list[dict]) -> dict[str, dict[str, date]]:
    """First date each application reached each status."""
    out: dict[str, dict[str, date]] = {}
    for e in events:
        d = _d(e["date"])
        if d:
            out.setdefault(e["key"], {}).setdefault(e["to"], d)
    return out


def learn(events: list[dict]) -> dict:
    r = reached(events)
    days: dict[str, int] = {}
    basis: dict[str, str] = {}
    samples: dict[str, int] = {}
    for a, b, name in STAGES:
        xs = [(st[b] - st[a]).days for st in r.values() if a in st and b in st and st[b] >= st[a]]
        samples[name] = len(xs)
        if len(xs) >= 2:
            days[name], basis[name] = round(statistics.median(xs)), "yours"
        else:
            days[name], basis[name] = DEFAULTS[name], "default"
    return {"days": days, "basis": basis, "samples": samples}


def estimate(rows: list[dict], events: list[dict], learned: dict, today: date) -> list[dict]:
    r = reached(events)
    d = learned["days"]
    out = []
    for row in rows:
        st = row.get("Status")
        if st not in LIVE:
            continue
        key = row["Key"]
        since = r.get(key, {}).get(st) or _d(row.get("Applied on")) or today
        remaining = {"Applied": d["to_screen"] + d["screen_to_interview"] + d["interview_to_offer"],
                     "Recruiter screen": d["screen_to_interview"] + d["interview_to_offer"],
                     "Interviewing": d["interview_to_offer"]}[st]
        stage_len = {"Applied": d["to_screen"], "Recruiter screen": d["screen_to_interview"], "Interviewing": d["interview_to_offer"]}[st]
        elapsed = (today - since).days
        # Past the usual time in this stage: assume it lands no sooner than a few days out.
        eta = max(today + timedelta(days=3), since + timedelta(days=remaining))
        # A scheduled next step means it's moving, not stalled; the clock restarts from that date.
        nxt = _d(row.get("Next action date"))
        scheduled = bool(nxt and nxt >= today and st in ("Recruiter screen", "Interviewing"))
        if scheduled:
            # Screen booked on nxt: interviews and an offer follow. Onsite booked on nxt: the decision follows.
            after = d["screen_to_interview"] + d["interview_to_offer"] if st == "Recruiter screen" else d["interview_to_offer"] // 2
            eta = max(eta, nxt + timedelta(days=after))
        out.append({"key": key, "company": row["Company"], "role": row["Role"], "status": st, "since": since.isoformat(),
                    "expected_offer": eta.isoformat(), "overdue": elapsed > stage_len * 1.5 and not scheduled, "scheduled": nxt.isoformat() if scheduled else None,
                    "basis": "yours" if all(v == "yours" for v in learned["basis"].values()) else "partly default"})
    return sorted(out, key=lambda x: x["expected_offer"])


def plan(rows: list[dict], events: list[dict], today: date, target: str | None = None, by: date | None = None) -> dict:
    learned = learn(events)
    est = estimate(rows, events, learned, today)
    full = sum(learned["days"].values())
    anchor: date | None = by
    tgt = None
    if target:
        t = target.lower()
        tgt = next((e for e in est if e["key"] == target or t in e["company"].lower()), None)
        if tgt:
            anchor = _d(tgt["expected_offer"])
        else:
            row = next((r for r in rows if r["Key"] == target or t in r["Company"].lower()), None)
            if row:  # not applied yet: its offer lands a full cycle after it's sent
                anchor = today + timedelta(days=full)
                tgt = {"key": row["Key"], "company": row["Company"], "role": row["Role"], "status": row["Status"], "expected_offer": anchor.isoformat()}
    if anchor is None:
        # No target: aim at the middle of the pack, so the fastest slow down a little and the slowest speed up.
        etas = sorted(_d(e["expected_offer"]) for e in est)
        anchor = etas[len(etas) // 2] if etas else today + timedelta(days=full)
    start, end = anchor - timedelta(days=WINDOW_DAYS // 2), anchor + timedelta(days=WINDOW_DAYS // 2)
    actions = []
    for e in est:
        if tgt and e["key"] == tgt["key"]:
            continue
        eta = _d(e["expected_offer"])
        if e["overdue"]:
            actions.append({**e, "action": "chase", "why": f"no movement since {e['since']} ({e['status']}): follow up once; if silent, treat as stalled"})
        elif eta < start:
            actions.append({**e, "action": "slow down", "why": f"offer due {eta}, {(start - eta).days} days before the window: ask for later interview dates, or for time to decide"})
        elif eta > end:
            actions.append({**e, "action": "speed up", "why": f"offer due {eta}, after the window: tell them you have other processes and ask to move faster"})
        else:
            actions.append({**e, "action": "on track", "why": f"offer due {eta}, inside the window"})
    apply_by = anchor - timedelta(days=full)
    queued = [r for r in rows if r.get("Status") in ("Shortlisted", "Drafting") and (not tgt or r["Key"] != tgt["key"])]
    for r in queued:
        late = apply_by < today
        actions.append({"key": r["Key"], "company": r["Company"], "role": r["Role"], "status": r["Status"],
                        "action": "apply now" if late or (apply_by - today).days <= 3 else f"apply by {apply_by}",
                        "why": f"a full cycle is ~{full} days" + ("; already past the ideal date, so its offer may come after the window" if late else "")})
    order = {"apply now": 0, "speed up": 1, "slow down": 2, "chase": 3, "on track": 5}
    actions.sort(key=lambda a: (order.get(a["action"], 3), a.get("expected_offer", "")))
    return {"today": today.isoformat(), "target": tgt, "window": {"start": start.isoformat(), "end": end.isoformat()},
            "learned": learned, "actions": actions,
            "note": "Estimates, not promises: companies move at their own pace. Ask each recruiter for their timeline and update the tracker."}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file", type=Path, default=me_dir() / "state" / "applications.csv")
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("window")
    p = sub.add_parser("plan"); p.add_argument("--target"); p.add_argument("--by")
    a = ap.parse_args(argv)
    today = _d(a.today) or date.today()
    rows, events = tracker.read(a.file), tracker.read_events(a.file)
    if a.cmd == "window":
        learned = learn(events)
        res = {"learned": learned, "processes": estimate(rows, events, learned, today)}
        if a.json:
            print(json.dumps(res, indent=1))
        else:
            d, b = learned["days"], learned["basis"]
            print("Stage days: " + ", ".join(f"{k.replace('_', ' ')} {d[k]} ({b[k]})" for k in d))
            for e in res["processes"]:
                print(f"  {e['expected_offer']}  {e['status']:<17} {e['company']} — {e['role']}{'  (overdue: chase)' if e['overdue'] else ''}")
        return 0
    res = plan(rows, events, today, a.target, _d(a.by))
    if a.json:
        print(json.dumps(res, indent=1))
    else:
        t = res["target"]
        print(f"Offer window {res['window']['start']} to {res['window']['end']}" + (f", around {t['company']} ({t['expected_offer']})" if t else ""))
        for x in res["actions"]:
            print(f"  {x['action']:<20} {x['company']} — {x['role']}: {x['why']}")
        print(res["note"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
