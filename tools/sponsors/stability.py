#!/usr/bin/env python3
"""Employer stability score, for people on a work visa: a layoff leaves an H-1B holder 60 days to find a
new sponsor and restarts any green card that isn't at I-140 approval.

    python tools/sponsors/stability.py "Databricks" [--json]
    python tools/sponsors/stability.py --watchlist            every watchlist company
    python tools/sponsors/stability.py "Acme" --date 2026-05-12 --source https://… [--people 120] [--note "…"]   record a layoff you found

Signals, each with its evidence:
- layoffs: state WARN notices (data/stability/warn.csv, shared and sourced) and layoffs you've found
  (me/research/layoffs.csv, every row with a source link);
- green-card follow-through: PERM cases withdrawn or denied (withdrawals cluster around layoffs);
- sponsorship depth: certified H-1B filings and PERM cases (data/sponsors);
- funding stage and runway notes from /research (me/research/<company>.yaml: stage, last_round, runway_note).
The score is 0-100 (higher = steadier) and is a prompt for questions, not a verdict.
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
from common.names import normalize_company_name  # noqa: E402
from common.paths import me_dir  # noqa: E402

LAYOFF_FIELDS = ["date", "company", "people", "source", "note"]


def _d(x):
    try:
        return date.fromisoformat(str(x)[:10]) if x else None
    except ValueError:
        return None


def _rows(p: Path) -> list[dict]:
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def _match(rows: list[dict], company: str, key: str) -> list[dict]:
    n = normalize_company_name(company)
    flat = n.replace(" ", "")
    return [r for r in rows if (r.get(key) or "") == n or (r.get(key) or "").startswith(n + " ") or (len(flat) >= 5 and (r.get(key) or "").replace(" ", "").startswith(flat))]


def layoffs(me: Path, company: str, since: date) -> list[dict]:
    out = []
    for p, src in ((ROOT / "data" / "stability" / "warn.csv", "WARN"), (me / "research" / "layoffs.csv", "found")):
        for r in _rows(p):
            norm = normalize_company_name(r.get("company") or r.get("employer") or "")
            if not norm:
                continue
            if _match([{"k": norm}], company, "k"):
                d = _d(r.get("date") or r.get("notice_date"))
                if d and d >= since:
                    out.append({"date": d.isoformat(), "people": int(r.get("people") or r.get("employees") or 0), "source": r.get("source") or r.get("url") or "", "kind": src,
                                "note": r.get("note") or r.get("city") or ""})
    return sorted(out, key=lambda x: x["date"], reverse=True)


def score(me: Path, company: str, today: date | None = None) -> dict:
    today = today or date.today()
    s, why = 70, []
    lays = layoffs(me, company, today - timedelta(days=548))
    if lays:
        recent = [x for x in lays if _d(x["date"]) >= today - timedelta(days=365)]
        hit = min(35, 15 * len(recent) + 5 * (len(lays) - len(recent)))
        s -= hit
        why.append(f"{len(lays)} layoff notice(s) in 18 months, latest {lays[0]['date']} ({lays[0]['kind']})")
    perm = _match(_rows(ROOT / "data" / "sponsors" / "us_perm.csv"), company, "employer_norm")
    cases = sum(int(r["cases"]) for r in perm)
    withdrawn = sum(int(r.get("withdrawn") or 0) for r in perm)
    denied = sum(int(r.get("denied") or 0) for r in perm)
    if cases >= 10:
        wr = withdrawn / cases
        if wr >= 0.15:
            s -= 15
            why.append(f"{withdrawn} of {cases} PERM cases withdrawn ({wr:.0%}): often a sign of layoffs or hiring freezes")
        elif wr <= 0.03:
            s += 5
            why.append(f"PERM cases rarely withdrawn ({withdrawn} of {cases})")
        if denied / cases >= 0.1:
            s -= 5
            why.append(f"{denied} PERM denials of {cases}")
    lca = _match(_rows(ROOT / "data" / "sponsors" / "us_lca.csv"), company, "employer_norm")
    filings = sum(int(r["filings"]) for r in lca)
    if filings >= 500:
        s += 8
        why.append(f"large, steady sponsor ({filings} H-1B filings)")
    elif filings == 0 and not lca:
        why.append("no H-1B filings found under this name")
    slug = re.sub(r"[^a-z0-9]+", "-", company.lower()).strip("-")
    rp = me / "research" / f"{slug}.yaml"
    if rp.exists():
        r = yaml.safe_load(rp.read_text()) or {}
        stage = str(r.get("stage") or "").lower()
        if stage in ("seed", "series a"):
            s -= 10
            why.append(f"early stage ({stage})")
        elif stage in ("public", "late", "series d", "series e", "series f", "pre-ipo"):
            s += 3
            why.append(f"{stage}")
        if r.get("runway_note"):
            why.append(f"runway: {r['runway_note']}")
    s = max(0, min(100, s))
    return {"company": company, "score": s, "band": "steady" if s >= 70 else "watch" if s >= 50 else "risky", "why": why, "layoffs": lays[:5],
            "ask": ["Has the team had layoffs or a hiring freeze in the last year?", "How is the company funded, and what's the runway?",
                    "If my role were affected, how does the company handle visa holders' 60-day grace period?"] if s < 70 else []}


def add_layoff(me: Path, company: str, d: str, source: str, people: int = 0, note: str = "") -> None:
    if not source.startswith("https://"):
        raise SystemExit("every layoff needs a source link (https://…)")
    p = me / "research" / "layoffs.csv"
    p.parent.mkdir(parents=True, exist_ok=True)
    new = not p.exists()
    with p.open("a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=LAYOFF_FIELDS)
        if new:
            w.writeheader()
        w.writerow({"date": d, "company": company, "people": people or "", "source": source, "note": note})


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("company", nargs="?")
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--watchlist", action="store_true")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--date"); ap.add_argument("--source"); ap.add_argument("--people", type=int, default=0); ap.add_argument("--note", default="")
    a = ap.parse_args(argv)
    if a.company and a.date and a.source:
        add_layoff(a.me, a.company, a.date, a.source, a.people, a.note)
        print(f"recorded a layoff at {a.company} on {a.date}")
    names = [a.company] if a.company else []
    if a.watchlist:
        w = a.me / "watchlist.yaml"
        names = [c["name"] for c in (yaml.safe_load(w.read_text()) or {}).get("companies") or []] if w.exists() else []
    if not names:
        ap.error("give a company or --watchlist")
    res = [score(a.me, n) for n in names]
    if a.json:
        print(json.dumps(res if len(res) > 1 else res[0], indent=1))
        return 0
    for r in sorted(res, key=lambda x: x["score"]):
        print(f"{r['score']:>3} {r['band']:<6} {r['company']}: " + ("; ".join(r["why"]) or "no warning signs in the data"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
