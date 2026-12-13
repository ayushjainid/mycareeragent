#!/usr/bin/env python3
"""Networking events finder: upcoming meetups and company events near you, matched to target companies.

    python tools/insights/events.py add --title "…" --date 2026-12-17 --url https://… [--host "…"] [--city "New York"] [--companies "Databricks,OpenAI"]
    python tools/insights/events.py upcoming [--days 30] [--json]
    python tools/insights/events.py going <id>  /  done <id> --met "Name (Company), …"

Claude finds events with web search (public listing pages only) and adds them here; this tool keeps them
in me/network/events.csv, drops past and duplicate ones, and ranks upcoming events by how many of your
target companies are involved (hosts, speakers, sponsors) and how close they are.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

FIELDS = ["id", "date", "title", "host", "city", "url", "companies", "status", "met", "added"]


def path(me: Path) -> Path:
    return me / "network" / "events.csv"


def load(me: Path) -> list[dict]:
    p = path(me)
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def save(me: Path, rows: list[dict]) -> None:
    p = path(me)
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows({k: r.get(k, "") for k in FIELDS} for r in rows)


def targets(me: Path) -> set[str]:
    out = set()
    w = me / "watchlist.yaml"
    if w.exists():
        out |= {c["name"].lower() for c in (yaml.safe_load(w.read_text()) or {}).get("companies") or [] if c.get("name")}
    p = me / "preferences.yaml"
    if p.exists():
        out |= {x.lower() for x in (((yaml.safe_load(p.read_text()) or {}).get("companies") or {}).get("prefer") or [])}
    return out


def score(e: dict, tgt: set[str], today: date) -> float:
    text = f"{e['title']} {e.get('host', '')} {e.get('companies', '')}".lower()
    hits = sum(1 for t in tgt if re.search(rf"\b{re.escape(t)}\b", text))
    days = (date.fromisoformat(e["date"]) - today).days
    return hits * 10 + (5 if re.search(r"\b(ai|llms?|agent\w*|genai|machine learning|forward deployed)\b", text) else 0) - days * 0.1


def upcoming(me: Path, days: int = 30, today: date | None = None) -> list[dict]:
    today = today or date.today()
    tgt = targets(me)
    rows = [r for r in load(me) if r.get("date") and today <= date.fromisoformat(r["date"]) <= today + timedelta(days=days) and r.get("status") != "skip"]
    for r in rows:
        r["score"] = round(score(r, tgt, today), 1)
        r["targets"] = sorted(t for t in tgt if t in f"{r['title']} {r.get('host', '')} {r.get('companies', '')}".lower())
    return sorted(rows, key=lambda r: -r["score"])


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--today")
    sub = ap.add_subparsers(dest="cmd", required=True)
    ad = sub.add_parser("add"); ad.add_argument("--title", required=True); ad.add_argument("--date", required=True); ad.add_argument("--url", required=True)
    ad.add_argument("--host", default=""); ad.add_argument("--city", default=""); ad.add_argument("--companies", default="")
    up = sub.add_parser("upcoming"); up.add_argument("--days", type=int, default=30); up.add_argument("--json", action="store_true")
    go = sub.add_parser("going"); go.add_argument("id")
    dn = sub.add_parser("done"); dn.add_argument("id"); dn.add_argument("--met", default="")
    a = ap.parse_args(argv)
    today = date.fromisoformat(a.today) if a.today else date.today()
    rows = load(a.me)
    if a.cmd == "add":
        eid = re.sub(r"[^a-z0-9]+", "-", f"{a.date} {a.title}".lower()).strip("-")[:60]
        if any(r["id"] == eid or r["url"] == a.url for r in rows):
            print(f"already listed: {eid}")
            return 0
        rows.append({"id": eid, "date": a.date, "title": a.title, "host": a.host, "city": a.city, "url": a.url, "companies": a.companies, "status": "", "met": "", "added": today.isoformat()})
        save(a.me, rows)
        print(eid)
        return 0
    if a.cmd in ("going", "done"):
        r = next((r for r in rows if r["id"] == a.id), None)
        if not r:
            sys.exit(f"no event {a.id}")
        r["status"] = a.cmd
        if a.cmd == "done":
            r["met"] = a.met
        save(a.me, rows)
        print(f"{a.id}: {a.cmd}" + (" — add the people you met to /asks or your contacts if you'll follow up" if a.cmd == "done" and a.met else ""))
        return 0
    ev = upcoming(a.me, a.days, today)
    if a.json:
        print(json.dumps(ev, indent=1))
        return 0
    if not ev:
        print("No upcoming events saved. Ask Claude to /events to look for some.")
    for e in ev:
        print(f"{e['date']}  {e['title']}{' @ ' + e['host'] if e.get('host') else ''}  {('targets: ' + ', '.join(e['targets'])) if e['targets'] else ''}  {e['url']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
