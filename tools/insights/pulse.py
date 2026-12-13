#!/usr/bin/env python3
"""Market pulse from your own scout history: postings per week by kind of role, which companies are
hiring more or less, and posted pay ranges over time.

    python tools/insights/pulse.py [--weeks 8] [--kind forward-deployed] [--json]

Reads me/state/candidates-*.json and seen.json (everything the job finder has seen, including roles that
were filtered out later). It's your slice of the market (your sources, roles and countries), not the
whole market: say so when quoting it.
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

FAMILIES = [(n, re.compile(rx, re.I)) for n, rx in json.loads((ROOT / "data" / "title_families.json").read_text())["families"]]


def kind(title: str) -> str:
    for n, rx in FAMILIES:
        if rx.search(title or ""):
            return n
    return "other"


def _d(x) -> date | None:
    try:
        return datetime.fromisoformat(str(x).replace("Z", "+00:00")).date()
    except ValueError:
        return None


def week(d: date) -> date:
    return d - timedelta(days=d.weekday())


def load(me: Path) -> list[dict]:
    """One record per role: first seen, company, title, kind, pay (when the posting gave one)."""
    roles: dict[str, dict] = {}
    seen_p = me / "state" / "seen.json"
    if seen_p.exists():
        for k, v in json.loads(seen_p.read_text()).items():
            d = _d(v.get("first"))
            if d and v.get("title"):
                roles[k] = {"key": k, "first": d, "company": v.get("company") or "", "title": v["title"], "pay": None}
    for f in sorted((me / "state").glob("candidates-*.json")):
        for c in json.loads(f.read_text()).get("candidates") or []:
            r = roles.setdefault(c["key"], {"key": c["key"], "first": _d(c.get("postedAt")) or _d(f.stem.rsplit("candidates-", 1)[-1]) or date.today(),
                                             "company": c["company"], "title": c["title"], "pay": None})
            pay = c.get("pay") or {}
            if pay.get("max"):
                r["pay"] = (pay.get("min") or pay["max"], pay["max"])
    for r in roles.values():
        r["kind"] = kind(r["title"])
    return list(roles.values())


def pulse(roles: list[dict], weeks: int = 8, only: str | None = None, today: date | None = None) -> dict:
    today = today or date.today()
    start = week(today) - timedelta(weeks=weeks - 1)
    rs = [r for r in roles if r["first"] >= start and (not only or r["kind"] == only)]
    by_week: dict[str, Counter] = defaultdict(Counter)
    for r in rs:
        by_week[week(r["first"]).isoformat()][r["kind"]] += 1
    half = start + timedelta(weeks=weeks // 2)
    early = Counter(r["company"] for r in rs if r["first"] < half)
    late = Counter(r["company"] for r in rs if r["first"] >= half)
    trend = []
    for c in set(early) | set(late):
        e, l_ = early[c], late[c]
        if e + l_ >= 3:
            trend.append({"company": c, "earlier": e, "recent": l_, "change": l_ - e})
    pays = defaultdict(list)
    for r in rs:
        if r["pay"]:
            pays[(r["kind"], "recent" if r["first"] >= half else "earlier")].append(r["pay"][1])
    pay = {f"{k}/{p}": {"n": len(v), "median_max": round(statistics.median(v))} for (k, p), v in sorted(pays.items()) if len(v) >= 3}
    return {"since": start.isoformat(), "roles": len(rs), "by_week": {w: dict(c) for w, c in sorted(by_week.items())},
            "rising": sorted([t for t in trend if t["change"] > 0], key=lambda t: -t["change"])[:8],
            "cooling": sorted([t for t in trend if t["change"] < 0], key=lambda t: t["change"])[:8], "pay": pay,
            "note": "Your sources, roles and countries only: a slice of the market, not all of it."}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--weeks", type=int, default=8)
    ap.add_argument("--kind")
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    p = pulse(load(a.me), a.weeks, a.kind, _d(a.today) if a.today else None)
    if a.json:
        print(json.dumps(p, indent=1))
        return 0
    print(f"{p['roles']} roles seen since {p['since']} ({p['note']})")
    for w, c in p["by_week"].items():
        print(f"  {w}: " + ", ".join(f"{k} {v}" for k, v in sorted(c.items(), key=lambda kv: -kv[1])))
    if p["rising"]:
        print("Hiring more: " + ", ".join(f"{t['company']} ({t['earlier']}→{t['recent']})" for t in p["rising"]))
    if p["cooling"]:
        print("Hiring less: " + ", ".join(f"{t['company']} ({t['earlier']}→{t['recent']})" for t in p["cooling"]))
    for k, v in p["pay"].items():
        print(f"Pay {k}: median top of range ${v['median_max']:,} (n={v['n']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
