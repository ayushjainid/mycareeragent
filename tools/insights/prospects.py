#!/usr/bin/env python3
"""Reach out before a role is posted: companies showing hiring signs (funding, new teams, enterprise push,
new offices) that have no open role for you yet.

    python tools/insights/prospects.py [--days 60] [--add "Company, signal text, https://source"] [--json]

Reads me/state/signals-latest.json (from /signals), the companies you've already got open roles or
applications at, and me/research/prospects.csv (companies you add by hand: funding news found with
/research, Series B-D enterprise-AI startups). Ranks companies by signal strength and fit with your
preferences, and leaves out any with an open matching role (apply to those instead).
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

WEIGHT = {"funding": 5, "team-building": 5, "enterprise-push": 4, "new-office": 3, "launch": 2, "leadership": 2, "caution": -8, "manual": 4}
FIELDS = ["date", "company", "category", "signal", "url"]


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def _d(x):
    try:
        return datetime.fromisoformat(str(x).replace("Z", "+00:00")).date()
    except ValueError:
        return None


def open_companies(me: Path) -> set[str]:
    """Companies where you already have an open role or an application in flight."""
    out = {norm(r["Company"]) for r in tracker.read(me / "state" / "applications.csv") if r["Status"] not in ("Rejected", "Withdrawn", "Skipped", "No response")}
    seen_p = me / "state" / "seen.json"
    if seen_p.exists():
        for v in json.loads(seen_p.read_text()).values():
            if v.get("status") in ("candidate", "ranked", "applied") and v.get("company"):
                out.add(norm(v["company"]))
    return out


def load_signals(me: Path, since: date) -> list[dict]:
    out = []
    p = me / "state" / "signals-latest.json"
    if p.exists():
        for s in json.loads(p.read_text()).get("signals") or []:
            d = _d(s.get("date")) if s.get("date") else None
            if d and d < since:
                continue
            for c in s.get("categories") or []:
                out.append({"company": s["company"], "category": c, "signal": s.get("title"), "url": s.get("link"), "date": s.get("date") or ""})
    m = me / "research" / "prospects.csv"
    if m.exists():
        for r in csv.DictReader(m.open(newline="", encoding="utf-8")):
            d = _d(r.get("date"))
            if not d or d >= since:
                out.append({**r, "category": r.get("category") or "manual"})
    return out


def rank(me: Path, days: int = 60, today: date | None = None) -> list[dict]:
    today = today or date.today()
    prefs = (yaml.safe_load((me / "preferences.yaml").read_text()) or {}) if (me / "preferences.yaml").exists() else {}
    prefer = {norm(x) for x in ((prefs.get("companies") or {}).get("prefer") or [])}
    avoid = {norm(x) for x in ((prefs.get("companies") or {}).get("avoid") or [])}
    busy = open_companies(me)
    by: dict[str, dict] = {}
    for s in load_signals(me, today - timedelta(days=days)):
        k = norm(s["company"])
        if not k or k in avoid:
            continue
        e = by.setdefault(k, {"company": s["company"], "score": 0, "signals": [], "has_open_role": k in busy})
        e["score"] += WEIGHT.get(s["category"], 1)
        e["signals"].append({k2: s.get(k2) for k2 in ("category", "signal", "url", "date")})
    out = []
    for k, e in by.items():
        if e["has_open_role"] or e["score"] <= 0:
            continue
        if k in prefer:
            e["score"] += 3
        try:
            sys.path.insert(0, str(ROOT / "tools" / "visa"))
            import visa
            rec = visa.employer(e["company"]) if hasattr(visa, "employer") else None
            e["sponsor"] = rec
        except Exception:  # noqa: BLE001
            e["sponsor"] = None
        out.append(e)
    return sorted(out, key=lambda x: -x["score"])


def add_manual(me: Path, line: str) -> None:
    parts = [x.strip() for x in line.split(",", 2)]
    company, signal = parts[0], parts[1] if len(parts) > 1 else ""
    url = parts[2] if len(parts) > 2 else ""
    p = me / "research" / "prospects.csv"
    p.parent.mkdir(parents=True, exist_ok=True)
    new = not p.exists()
    with p.open("a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow({"date": date.today().isoformat(), "company": company, "category": "manual", "signal": signal, "url": url})


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--days", type=int, default=60)
    ap.add_argument("--add")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    if a.add:
        add_manual(a.me, a.add)
    r = rank(a.me, a.days)
    if a.json:
        print(json.dumps(r, indent=1, default=str))
        return 0
    if not r:
        print("No prospects yet: run /signals, or add funding news you find with --add \"Company, what happened, https://source\".")
    for e in r[:15]:
        top = e["signals"][0]
        print(f"{e['score']:>3}  {e['company']}: {top['category']} — {top['signal']}" + (f" ({len(e['signals'])} signals)" if len(e["signals"]) > 1 else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
