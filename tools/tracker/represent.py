#!/usr/bin/env python3
"""Agency double-submission guard: before an agency recruiter submits you anywhere, check you haven't
already applied there or given another agency the right to represent you.

    python tools/tracker/represent.py check --company "Acme" [--role "ML Engineer"] [--agency "TechStaff"]
    python tools/tracker/represent.py grant --agency "TechStaff" --recruiter "Raj" --company "Acme" --role "ML Engineer" [--days 90]
    python tools/tracker/represent.py list

Being submitted twice for the same role (you directly plus an agency, or two agencies) can disqualify you
or start a fee dispute. Grants live in me/network/represent.csv; applications come from the tracker.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

FIELDS = ["date", "agency", "recruiter", "company", "role", "expires", "notes"]


def norm(s: str) -> str:
    s = re.sub(r"[^a-z0-9 ]+", " ", (s or "").lower())
    s = re.sub(r"\b(inc|llc|ltd|corp|corporation|co|company|technologies|technology|labs)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _d(x):
    try:
        return date.fromisoformat(str(x)[:10])
    except ValueError:
        return None


def grants(me: Path) -> list[dict]:
    p = me / "network" / "represent.csv"
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def check(me: Path, company: str, role: str = "", agency: str = "", today: date | None = None) -> dict:
    today = today or date.today()
    c = norm(company)
    rows = [r for r in tracker.read(me / "state" / "applications.csv") if norm(r["Company"]) == c and r["Status"] not in ("Skipped",)]
    applied = [r for r in rows if r.get("Applied on") and (_d(r["Applied on"]) or date.min) >= today - timedelta(days=183)]
    live = [g for g in grants(me) if norm(g["company"]) == c and (not g.get("expires") or (_d(g["expires"]) or date.max) >= today)]
    other_agency = [g for g in live if norm(g["agency"]) != norm(agency)]
    same_role = lambda r: not role or norm(role) in norm(r.get("Role") or r.get("role") or "") or norm(r.get("Role") or r.get("role") or "") in norm(role)  # noqa: E731
    reasons = []
    for r in applied:
        reasons.append(f"you applied {'to this role' if same_role(r) else 'there'} directly on {r['Applied on']} ({r['Role']}, {r['Status']})")
    for g in other_agency:
        reasons.append(f"{g['agency']} has your right to represent at {g['company']} ({g['role'] or 'any role'}) until {g.get('expires') or 'no end date'}")
    blocked = any(same_role(r) for r in applied) or any(same_role(g) for g in other_agency)
    verdict = "don't" if blocked else "ask first" if reasons else "ok"
    return {"company": company, "role": role, "verdict": verdict, "reasons": reasons,
            "say": ("Thanks — I've already been submitted for this role, so please don't submit me." if blocked else
                    "Before you submit me, please confirm which role and send the job link; I've been in touch with them before." if reasons else
                    "Fine to proceed once you confirm in writing which role you'll submit me for, and that you won't submit me anywhere else without asking.")}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    ck = sub.add_parser("check"); ck.add_argument("--company", required=True); ck.add_argument("--role", default=""); ck.add_argument("--agency", default="")
    gr = sub.add_parser("grant"); gr.add_argument("--agency", required=True); gr.add_argument("--recruiter", default=""); gr.add_argument("--company", required=True)
    gr.add_argument("--role", default=""); gr.add_argument("--days", type=int, default=90); gr.add_argument("--notes", default="")
    sub.add_parser("list")
    a = ap.parse_args(argv)
    if a.cmd == "check":
        print(json.dumps(check(a.me, a.company, a.role, a.agency), indent=1))
        return 0
    if a.cmd == "grant":
        p = a.me / "network" / "represent.csv"
        p.parent.mkdir(parents=True, exist_ok=True)
        new = not p.exists()
        with p.open("a", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS)
            if new:
                w.writeheader()
            w.writerow({k: tracker.safe_cell(v) for k, v in {"date": date.today().isoformat(), "agency": a.agency, "recruiter": a.recruiter, "company": a.company,
                        "role": a.role, "expires": (date.today() + timedelta(days=a.days)).isoformat(), "notes": a.notes}.items()})
        print(f"recorded: {a.agency} may submit you to {a.company} ({a.role or 'any role'}) for {a.days} days")
        return 0
    for g in grants(a.me):
        print(f"{g['date']}  {g['agency']} → {g['company']} ({g['role'] or 'any'}) until {g['expires']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
