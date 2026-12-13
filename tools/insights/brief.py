#!/usr/bin/env python3
"""The daily phone brief: today's interviews, replies you owe, deadlines, follow-ups and the top new roles,
short enough for one notification.

    python tools/insights/brief.py [--today 2026-12-13] [--json]

Prints a one-paragraph `push` line (under ~300 characters, for the phone notification) and a fuller
markdown version. Reads the tracker, offer deadlines, reply-watch state, references due and the latest
candidate files.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
sys.path.insert(0, str(ROOT / "tools" / "comp"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

CLOSED = {"Rejected", "Withdrawn", "Accepted", "No response", "Skipped"}


def _d(x):
    try:
        return date.fromisoformat(str(x)[:10]) if x else None
    except ValueError:
        return None


def top_new(me: Path, n: int = 3) -> list[dict]:
    seen_p = me / "state" / "seen.json"
    seen = json.loads(seen_p.read_text()) if seen_p.exists() else {}
    files = sorted((me / "state").glob("candidates-*.json")) + sorted((me / "state").glob("alert-candidates-*.json"))
    cands = {}
    for f in files[-4:]:
        for c in json.loads(f.read_text()).get("candidates") or []:
            st = (seen.get(c["key"]) or {}).get("status", "candidate")
            if st in ("candidate", "ranked") and c["key"] not in cands:
                score = (seen.get(c["key"]) or {}).get("score") or c.get("prescore") or 0
                cands[c["key"]] = {"company": c["company"], "title": c["title"], "score": score, "ranked": st == "ranked"}
    return sorted(cands.values(), key=lambda x: (-int(x["ranked"]), -float(x["score"])))[:n]


def build(me: Path, today: date) -> dict:
    rows = tracker.read(me / "state" / "applications.csv")
    todays, overdue = [], []
    for r in rows:
        nd = _d(r.get("Next action date"))
        if r["Status"] in CLOSED or not nd:
            continue
        if nd == today:
            todays.append(f"{r['Company']}: {r.get('Next action') or r['Status']}")
        elif nd < today:
            overdue.append(f"{r['Company']}: {r.get('Next action') or 'follow up'} (since {nd})")
    replies = []
    rw = me / "state" / "replywatch-latest.json"
    if rw.exists():
        replies = [f"{w['from']} ({w['hours_waiting']}h)" for w in json.loads(rw.read_text()).get("waiting") or []]
    try:
        import deadlines
        dls = [f"{x['company']} offer deadline {x['deadline']}" for x in deadlines.deadlines(me, today) if x["days_left"] <= 3]
    except Exception:  # noqa: BLE001
        dls = []
    try:
        import references
        refs = [f"brief {x['name']} for {x['company']}" for x in references.due(me, today) if x["ref"]]
    except Exception:  # noqa: BLE001
        refs = []
    new = top_new(me)
    parts = []
    if todays:
        parts.append("Today: " + "; ".join(todays))
    if dls:
        parts.append("Deadline: " + "; ".join(dls))
    if replies:
        parts.append(f"Reply to {len(replies)}: " + ", ".join(replies[:2]))
    if overdue:
        parts.append(f"{len(overdue)} overdue follow-up(s)")
    if new:
        parts.append("New: " + "; ".join(f"{x['company']} {x['title']}" for x in new))
    push = ". ".join(parts) or "Nothing due today. One application or one mock moves things forward."
    if len(push) > 300:
        push = push[:297].rstrip() + "…"
    md = [f"**{today:%a %d %b}**"]
    for title, items in (("Today", todays), ("Offer deadlines", dls), ("Replies you owe", replies), ("Overdue", overdue), ("References", refs),
                         ("Top new roles", [f"{x['company']} — {x['title']} ({x['score']})" for x in new])):
        if items:
            md.append(f"- {title}: " + "; ".join(items))
    return {"date": today.isoformat(), "push": push, "markdown": "\n".join(md), "counts": {"today": len(todays), "overdue": len(overdue), "replies": len(replies), "new": len(new)}}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    b = build(a.me, _d(a.today) or date.today())
    print(json.dumps(b, indent=1) if a.json else f"{b['push']}\n\n{b['markdown']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
