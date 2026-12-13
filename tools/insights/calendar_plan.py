#!/usr/bin/env python3
"""Calendar events for an interview: the interview itself, a prep block the day before (with the
interview-day sheet), and a short block afterwards for notes and thank-you emails.

    python tools/insights/calendar_plan.py <application key> --round onsite --start 2026-12-18T14:00 [--minutes 60] [--tz America/New_York]

Prints event specs as JSON for Claude to create with the Google Calendar connector (after the user says
yes). Nothing is created here. Prep time comes from me/config.yaml → schedule.prep (default 19:00-20:00).
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, time, timedelta
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402


def _hm(s: str, default: time) -> time:
    try:
        h, m = str(s).split(":")
        return time(int(h), int(m))
    except (ValueError, AttributeError):
        return default


def plan(me: Path, key: str, round_: str, start: datetime, minutes: int = 60, tz: str | None = None) -> list[dict]:
    cfg = (yaml.safe_load((me / "config.yaml").read_text()) or {}) if (me / "config.yaml").exists() else {}
    sched = cfg.get("schedule") or {}
    tz = tz or (sched.get("interviews") or {}).get("time_zone") or "America/New_York"
    prep = sched.get("prep") or {}
    p_start, p_end = _hm(prep.get("start", "19:00"), time(19)), _hm(prep.get("end", "20:00"), time(20))
    row = next((r for r in tracker.read(me / "state" / "applications.csv") if r["Key"] == key), None)
    company, role = (row["Company"], row["Role"]) if row else (key.split("__")[0].title(), "")
    packet = me / "applications" / key / f"dayof-{round_}.md"
    end = start + timedelta(minutes=minutes)
    day_before = start.date() - timedelta(days=1)
    desc = f"{company} — {role} ({round_}).\nInterview-day sheet: {packet if packet.exists() else 'run /dayof ' + key + ' ' + round_}"
    events = [
        {"kind": "interview", "summary": f"Interview: {company} — {round_}", "start": start.isoformat(), "end": end.isoformat(), "timeZone": tz,
         "description": desc + (f"\nPosting: {row['Posting URL']}" if row and row.get("Posting URL") else ""), "reminders_minutes": [60, 15]},
        {"kind": "prep", "summary": f"Prep: {company} {round_}", "start": datetime.combine(day_before, p_start).isoformat(),
         "end": datetime.combine(day_before, p_end).isoformat(), "timeZone": tz,
         "description": f"Read the interview-day sheet, run one /mock {round_ if round_ in ('behavioral', 'system-design', 'decomposition', 'coding') else ''} warm-up, pick 3 stories.\n{desc}"},
        {"kind": "follow-up", "summary": f"Notes + thank-yous: {company}", "start": (end + timedelta(minutes=30)).isoformat(),
         "end": (end + timedelta(minutes=60)).isoformat(), "timeZone": tz, "description": f"/debrief {key} {round_}: questions asked, how it went, thank-you drafts."},
    ]
    return events


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("key")
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--round", required=True)
    ap.add_argument("--start", required=True, help="local time, e.g. 2026-12-18T14:00")
    ap.add_argument("--minutes", type=int, default=60)
    ap.add_argument("--tz")
    a = ap.parse_args(argv)
    print(json.dumps(plan(a.me, a.key, a.round, datetime.fromisoformat(a.start), a.minutes, a.tz), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
