#!/usr/bin/env python3
"""Referral asks: who you asked, when, what happened, and when to nudge.

    python tools/insights/asks.py add --company Databricks --contact "Jane Doe" --role "Sr FDE" [--key databricks__sr-fde]
                                      [--channel linkedin|email|text] [--warmth 60] [--source linkedin]
    python tools/insights/asks.py update <id> --status replied|referred|declined|no-reply [--outcome screen|interview|offer|none] [--notes …]
    python tools/insights/asks.py due [--days 5]       asks with no reply after N days: nudge once, then let go
    python tools/insights/asks.py stats                 reply and referral rates, by warmth and by source

Stored in me/network/asks.csv (private).
"""
from __future__ import annotations

import argparse
import csv
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

FIELDS = ["id", "date", "company", "role", "key", "contact", "channel", "warmth", "source", "status", "nudged", "outcome", "updated", "notes"]
STATUSES = ["asked", "replied", "referred", "declined", "no-reply"]
OUTCOMES = ["", "none", "screen", "interview", "offer"]


def load(p: Path) -> list[dict]:
    if not p.exists():
        return []
    with p.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def save(p: Path, rows: list[dict]) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, "") for k in FIELDS})


def add(rows: list[dict], today: date, **kw) -> dict:
    n = 1 + max((int(r["id"]) for r in rows if r["id"].isdigit()), default=0)
    row = {"id": str(n), "date": today.isoformat(), "status": "asked", "nudged": "", "outcome": "", "updated": today.isoformat(), **{k: v or "" for k, v in kw.items()}}
    rows.append(row)
    return row


def due(rows: list[dict], today: date, days: int = 5) -> list[dict]:
    out = []
    for r in rows:
        if r["status"] != "asked":
            continue
        age = (today - date.fromisoformat(r["updated"] or r["date"])).days
        if age >= days:
            out.append({**r, "age": age, "action": "let it go (mark no-reply)" if r["nudged"] else "one short nudge"})
    return out


def stats(rows: list[dict]) -> dict:
    def rate(group: list[dict]) -> dict:
        n = len(group)
        replied = sum(r["status"] in ("replied", "referred", "declined") for r in group)
        referred = sum(r["status"] == "referred" for r in group)
        interviews = sum(r["outcome"] in ("interview", "offer") for r in group)
        return {"asked": n, "replied": replied, "referred": referred, "interviews": interviews,
                "reply_rate": round(replied / n, 2) if n else None, "referral_rate": round(referred / n, 2) if n else None}
    def band(r: dict) -> str:  # a 0-100 score from `scout referrals match`, or a word (close, alumni, cold…)
        w = (r.get("warmth") or "").strip().lower()
        if w.isdigit():
            return "warm (40+)" if int(w) >= 40 else "cold (<40)"
        return w or "unknown"
    by: dict[str, dict] = {"all": rate(rows)}
    for name, key in (("by_warmth", band), ("by_source", lambda r: r.get("source") or "unknown"), ("by_channel", lambda r: r.get("channel") or "unknown")):
        groups: dict[str, list[dict]] = {}
        for r in rows:
            groups.setdefault(key(r), []).append(r)
        by[name] = {k: rate(v) for k, v in groups.items()}
    return by


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file", type=Path, default=me_dir() / "network" / "asks.csv")
    ap.add_argument("--today")
    sub = ap.add_subparsers(dest="cmd", required=True)
    ad = sub.add_parser("add")
    for f in ("company", "contact"):
        ad.add_argument(f"--{f}", required=True)
    for f in ("role", "key", "channel", "warmth", "source", "notes"):
        ad.add_argument(f"--{f}")
    up = sub.add_parser("update"); up.add_argument("id"); up.add_argument("--status", choices=STATUSES); up.add_argument("--outcome", choices=OUTCOMES[1:]); up.add_argument("--notes"); up.add_argument("--nudged", action="store_true")
    du = sub.add_parser("due"); du.add_argument("--days", type=int, default=5)
    sub.add_parser("stats")
    sub.add_parser("list")
    a = ap.parse_args(argv)
    today = date.fromisoformat(a.today) if a.today else date.today()
    rows = load(a.file)
    if a.cmd == "add":
        r = add(rows, today, company=a.company, contact=a.contact, role=a.role, key=a.key, channel=a.channel, warmth=a.warmth, source=a.source, notes=a.notes)
        save(a.file, rows)
        print(f"ask #{r['id']}: {r['contact']} at {r['company']} — nudge on {today + timedelta(days=5)} if no reply")
    elif a.cmd == "update":
        r = next((x for x in rows if x["id"] == a.id), None)
        if not r:
            sys.exit(f"no ask #{a.id}")
        for k in ("status", "outcome", "notes"):
            if getattr(a, k):
                r[k] = getattr(a, k)
        if a.nudged:
            r["nudged"] = today.isoformat()
        r["updated"] = today.isoformat()
        save(a.file, rows)
        print(f"ask #{r['id']}: {r['status']}{' / ' + r['outcome'] if r['outcome'] else ''}")
    elif a.cmd == "due":
        for r in due(rows, today, a.days):
            print(f"#{r['id']} {r['contact']} at {r['company']} ({r['age']} days): {r['action']}")
    elif a.cmd == "list":
        for r in rows:
            print(f"#{r['id']} {r['date']} {r['status']:<9} {r['contact']} at {r['company']} {r['role']} {r['outcome']}")
    else:
        import json
        print(json.dumps(stats(rows), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
