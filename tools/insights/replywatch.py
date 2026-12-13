#!/usr/bin/env python3
"""Recruiter reply alerts: which recruiter or hiring-manager emails have waited too long for your reply.

    python tools/insights/replywatch.py threads.json [--hours 12] [--now 2026-12-13T09:00] [--json]

threads.json is what Claude collects from Gmail (read-only): a list of
  {"thread_id", "from_name", "from_email", "subject", "last_inbound", "last_outbound"}   (ISO times)
This tool decides which are job-search threads (tracker companies, contacts, recruiter words), which are
waiting on you, how urgent each is, and which ones it has already alerted about (me/state/replywatch.json),
so the same thread isn't pushed to your phone more than once every --hours.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

JOB_WORDS = re.compile(r"\b(recruit\w*|talent|hiring|interview\w*|opportunit\w+|role|position|offer|onsite|on-site|screen|candidate|application|next steps|availability|schedule)\b", re.I)
NOREPLY = re.compile(r"no-?reply|do-?not-?reply|notifications?@|jobalerts|alerts?@|mailer|newsletter", re.I)
URGENT_STATUS = {"Offer": "high", "Interviewing": "high", "Recruiter screen": "high", "Applied": "normal"}


def _t(s: str | None) -> datetime | None:
    if not s:
        return None
    try:
        d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def company_domains(me: Path) -> dict[str, dict]:
    """email domain -> tracker row, from Posting URL hosts and data/companies.csv domains."""
    import csv
    rows = tracker.read(me / "state" / "applications.csv")
    names = {re.sub(r"[^a-z0-9]", "", r["Company"].lower()): r for r in rows}
    out = {}
    p = ROOT / "data" / "companies.csv"
    if p.exists():
        for c in csv.DictReader(p.open(newline="", encoding="utf-8")):
            r = names.get(re.sub(r"[^a-z0-9]", "", c["name"].lower()))
            if r and c.get("domain"):
                out[c["domain"].lower()] = r
    for k, r in names.items():
        out.setdefault(f"{k}.com", r)
        out.setdefault(f"{k}.ai", r)
        out.setdefault(f"{k}.io", r)
    return out


def classify(threads: list[dict], me: Path, now: datetime, hours: float) -> list[dict]:
    domains = company_domains(me)
    out = []
    for t in threads:
        email = (t.get("from_email") or "").lower()
        if NOREPLY.search(email):
            continue
        dom = email.rsplit("@", 1)[-1]
        row = domains.get(dom) or next((r for d, r in domains.items() if dom.endswith("." + d)), None)
        job = bool(row) or bool(JOB_WORDS.search(f"{t.get('subject', '')}"))
        if not job:
            continue
        inbound, outbound = _t(t.get("last_inbound")), _t(t.get("last_outbound"))
        if not inbound or (outbound and outbound >= inbound):
            continue
        waited = (now - inbound).total_seconds() / 3600
        if waited < hours:
            continue
        prio = URGENT_STATUS.get(row["Status"], "normal") if row else "normal"
        if waited >= 48:
            prio = "high"
        out.append({"thread_id": t.get("thread_id"), "from": t.get("from_name") or email, "email": email, "subject": t.get("subject"),
                    "hours_waiting": round(waited), "priority": prio, "company": row["Company"] if row else None, "status": row["Status"] if row else None})
    return sorted(out, key=lambda x: (x["priority"] != "high", -x["hours_waiting"]))


def new_alerts(waiting: list[dict], me: Path, now: datetime, hours: float) -> list[dict]:
    """Only threads not alerted in the last `hours`; records the alert time."""
    p = me / "state" / "replywatch.json"
    state = json.loads(p.read_text()) if p.exists() else {}
    fresh = []
    for w in waiting:
        last = _t(state.get(w["thread_id"]))
        if not last or now - last >= timedelta(hours=hours):
            fresh.append(w)
            state[w["thread_id"]] = now.isoformat()
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(state, indent=1))
    return fresh


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("threads", type=Path)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--hours", type=float, default=12)
    ap.add_argument("--now")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    now = _t(a.now) or datetime.now(timezone.utc)
    waiting = classify(json.loads(a.threads.read_text()), a.me, now, a.hours)
    fresh = new_alerts(waiting, a.me, now, a.hours)
    (a.me / "state" / "replywatch-latest.json").write_text(json.dumps({"at": now.isoformat(), "waiting": waiting}, indent=1))
    if a.json:
        print(json.dumps({"waiting": waiting, "notify": fresh}, indent=1))
        return 0
    if not waiting:
        print("Nothing waiting on you.")
    for w in waiting:
        print(f"{'!' if w['priority'] == 'high' else ' '} {w['hours_waiting']}h  {w['from']} — {w['subject']}" + (f"  [{w['company']}, {w['status']}]" if w["company"] else ""))
    if fresh:
        print(f"Notify: {len(fresh)} thread(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
