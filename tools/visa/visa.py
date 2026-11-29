#!/usr/bin/env python3
"""US work-visa and green-card planning: employer evidence and your own timeline.

    python tools/visa/visa.py employer "Databricks" [--title "software engineer"]
    python tools/visa/visa.py compare "Databricks" "Snowflake" "Sierra"
    python tools/visa/visa.py timeline [--file me/immigration.yaml] [--today 2026-11-28]
    python tools/visa/visa.py title "forward deployed engineer" [--top 25] [--companies A,B]

`employer` reads data/sponsors/us_lca.csv, us_perm.csv and us_wages.csv (built from DOL disclosure
data). `timeline` reads your own dates from me/immigration.yaml and works out the H-1B six-year date,
which AC21 extensions you could use, and what a job change keeps or restarts.

This is planning arithmetic on public rules, not legal advice. Every output says what it assumed;
confirm the plan with an immigration attorney before acting on it.
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
sys.path.insert(0, str(ROOT / "tools"))
from common.names import normalize_company_name  # noqa: E402
from common.titles import title_family  # noqa: E402

DATA = ROOT / "data" / "sponsors"


# ------------------------------------------------------------------ employer evidence

def _rows(name: str) -> list[dict]:
    p = DATA / name
    if not p.exists():
        return []
    with p.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _match(rows: list[dict], company: str) -> list[dict]:
    """Exact normalized name, or entities that start with it ("GOOGLE" ~ "GOOGLE CLOUD")."""
    n = normalize_company_name(company)
    exact = [r for r in rows if r["employer_norm"] == n]
    if exact:
        return exact
    pre = [r for r in rows if r["employer_norm"].startswith(n + " ")]
    if pre:
        return pre
    # "WALMART" vs "WAL MART ASSOCIATES": compare with the spaces taken out.
    flat = n.replace(" ", "")
    return [r for r in rows if r["employer_norm"].replace(" ", "").startswith(flat)] if len(flat) >= 5 else []


def _int(v) -> int:
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def employer(company: str, title: str | None = None) -> dict:
    lca = _match(_rows("us_lca.csv"), company)
    perm = _match(_rows("us_perm.csv"), company)
    wages = _rows("us_wages.csv")
    fam = title_family(title) if title else None
    w_emp = [r for r in _match(wages, company) if not fam or r["title_family"] == fam]
    w_mkt = [r for r in wages if r["employer_norm"] == "*" and fam and r["title_family"] == fam]
    h1b = sum(_int(r["filings"]) for r in lca)
    computer = sum(_int(r["computer_filings"]) for r in lca)
    if not lca:  # detail file not built yet: fall back to the summary /scout uses
        us = [r for r in _rows("sponsors.csv") if r.get("country") == "US"]
        computer = sum(_int(r["filings"]) for r in _match(us, company))
    cases = sum(_int(r["cases"]) for r in perm)
    certified = sum(_int(r["certified"]) for r in perm)
    denied = sum(_int(r["denied"]) for r in perm)
    days = [(_int(r["median_days"]), _int(r["cases"])) for r in perm if r.get("median_days")]
    median_days = round(sum(d * n for d, n in days) / sum(n for _, n in days)) if days else None
    if not lca and not perm and computer:
        verdict = "files H-1Bs (summary data only; PERM detail not built yet: run the refresh-us-data workflow)"
    elif not lca and not perm:
        verdict = "no DOL records under this name (check the legal entity name, or the data may not be built yet)"
    elif cases == 0:
        verdict = "files H-1Bs but no PERM cases in this period: ask early whether they sponsor green cards"
    elif certified / max(1, cases) >= 0.85 and cases >= 10:
        verdict = "active green-card sponsor with a strong certification record"
    else:
        verdict = "sponsors green cards; check timing and the role's category with the recruiter"
    return {
        "company": company, "entities": sorted({r["employer_name"] for r in lca + perm})[:8],
        "h1b": {"lca_filings": h1b, "computer_occupations": computer, "period": _period(lca)},
        "perm": {"cases": cases, "certified": certified, "denied": denied, "certified_rate": round(certified / cases, 2) if cases else None,
                 "median_days_to_decision": median_days, "period": _period(perm)},
        "wages": [{k: r[k] for k in ("employer_norm", "title_family", "n", "p25", "p50", "p75")} for r in sorted(w_emp, key=lambda r: -_int(r["n"]))[:6]],
        "market": [{k: r[k] for k in ("title_family", "n", "p25", "p50", "p75")} for r in w_mkt][:1],
        "verdict": verdict,
        "source": "DOL OFLC disclosure data, see data/sponsors/US_SOURCE.md" if (DATA / "US_SOURCE.md").exists() else "DOL OFLC disclosure data",
    }


def by_title(title: str, top: int = 25, companies: list[str] | None = None) -> dict:
    """Employers that sponsored this job title (its title family) on certified H-1B LCAs, most filings first.
    Only employer/title groups with 3+ filings are in the data, so small sponsors of a title don't show."""
    fam = title_family(title)
    rows = [r for r in _rows("us_wages.csv") if r["title_family"] == fam and r["employer_norm"] != "*"]
    if companies:
        want = {normalize_company_name(c) for c in companies}
        rows = [r for r in rows if r["employer_norm"] in want or any(r["employer_norm"].startswith(w + " ") for w in want)]
    rows.sort(key=lambda r: -_int(r["n"]))
    market = next((r for r in _rows("us_wages.csv") if r["employer_norm"] == "*" and r["title_family"] == fam), None)
    similar = sorted({r["title_family"] for r in _rows("us_wages.csv") if fam and fam.split()[-1] in r["title_family"].split() and r["title_family"] != fam
                      and all(w in r["title_family"] for w in fam.split()[:1])})[:8]
    return {"title": title, "title_family": fam, "employers": len(rows),
            "top": [{"employer": r["employer_norm"], "filings": _int(r["n"]), "p25": _int(r["p25"]), "p50": _int(r["p50"]), "p75": _int(r["p75"])} for r in rows[:top]],
            "market": {k: _int(market[k]) for k in ("n", "p25", "p50", "p75")} if market else None,
            "similar_titles": similar,
            "note": "Certified H-1B LCAs with this title family, groups of 3+ only. Base wages as declared; not total comp."}


def _period(rows: list[dict]) -> str | None:
    s = [r["period_start"] for r in rows if r.get("period_start")]
    e = [r["period_end"] for r in rows if r.get("period_end")]
    return f"{min(s)} to {max(e)}" if s and e else None


# ------------------------------------------------------------------ personal timeline

def _d(v) -> date | None:
    if not v:
        return None
    if isinstance(v, date):
        return v
    try:
        return date.fromisoformat(str(v)[:10])
    except ValueError:
        return None


def add_years(d: date, years: int) -> date:
    try:
        return d.replace(year=d.year + years)
    except ValueError:  # 29 Feb
        return d.replace(year=d.year + years, day=28)


def timeline(imm: dict, today: date) -> dict:
    """Work out the H-1B six-year date, extension options and what a job change keeps. Pure."""
    h = imm.get("h1b") or {}
    gc = imm.get("green_card") or {}
    notes: list[str] = []
    assumptions: list[str] = []

    start = _d(h.get("first_start"))
    recapture = int(h.get("days_outside_us_recapturable") or 0)
    six_year = add_years(start, 6) + timedelta(days=recapture) if start else None
    if not start:
        assumptions.append("h1b.first_start is missing: the six-year date can't be computed")
    if recapture:
        assumptions.append(f"{recapture} days outside the US added back (recapture needs proof of travel)")

    perm_filed, i140_filed, i140_ok = _d(gc.get("perm_filed")), _d(gc.get("i140_filed")), _d(gc.get("i140_approved"))
    i485_filed = _d(gc.get("i485_filed"))
    pd_date = _d(gc.get("priority_date")) or perm_filed
    category = gc.get("category") or "unknown"

    def days_until(d: date | None) -> int | None:
        return (d - today).days if d else None

    ext_1yr = bool(six_year and (perm_filed or i140_filed) and ((perm_filed or i140_filed) <= six_year - timedelta(days=365)))
    ext_3yr = bool(i140_ok)
    i140_vested = bool(i140_ok and (today - i140_ok).days >= 180)
    ac21_204j = bool(i485_filed and (today - i485_filed).days >= 180 and i140_ok)

    if six_year:
        notes.append(f"H-1B six-year date: {six_year} ({days_until(six_year)} days from today).")
    if ext_3yr:
        notes.append("I-140 approved: 3-year H-1B extensions past six years are available while your priority date isn't current (AC21 §104(c)), "
                     "including with a new employer.")
    elif ext_1yr:
        notes.append("PERM or I-140 was filed 365+ days before the six-year date: 1-year extensions are available while it's pending (AC21 §106(a)).")
    if i140_vested:
        notes.append(f"I-140 approved {i140_ok} (180+ days ago): if you leave, your employer withdrawing it doesn't revoke it, "
                     f"so you keep the priority date{f' {pd_date}' if pd_date else ''} for a new employer's I-140.")
    elif i140_ok:
        vest = i140_ok + timedelta(days=180)
        notes.append(f"I-140 approved {i140_ok}: it becomes withdrawal-proof on {vest} ({days_until(vest)} days). "
                     "Leaving before then risks losing the priority date if the employer withdraws it.")
    if ac21_204j:
        notes.append("I-485 pending 180+ days with an approved I-140: you can port to a same-or-similar job without a new PERM (AC21 §204(j), Supplement J).")

    # What a switch costs
    switch: list[str] = ["H-1B transfer: the new employer files a change-of-employer petition; no lottery, since you've already been counted against the cap. "
                         "You can usually start once it's filed, if you're in valid status."]
    if not ac21_204j:
        switch.append("Green card: the new employer starts a new PERM and I-140 (typically 1 to 2 years before I-140 approval; see each employer's PERM median days).")
    if i140_vested:
        switch.append("Your priority date carries over to the new I-140, so the queue position isn't lost.")
    elif not i140_ok:
        switch.append("No approved I-140 yet: the green-card clock restarts from zero with the new employer.")
    if six_year and not ext_3yr:
        need_by = six_year - timedelta(days=365)
        left = days_until(need_by)
        switch.append(f"To extend past {six_year} without an approved I-140, a PERM must be filed by {need_by} "
                      f"({left} days from today){' — already passed' if left is not None and left < 0 else ''}.")
        if left is not None and left < 365:
            notes.append(f"Timing is tight: under a year to get a PERM filed. Ask each employer how fast they file PERM for new hires.")

    risk = "low"
    if six_year and not ext_3yr and not ext_1yr and (days_until(six_year) or 0) < 2 * 365:
        risk = "high"
    elif not i140_vested and i140_ok:
        risk = "medium"
    elif not i140_ok and six_year and (days_until(six_year) or 0) < 3 * 365:
        risk = "medium"

    return {
        "today": today.isoformat(), "status": h.get("status", "H-1B"), "employer": gc.get("employer") or h.get("employer"),
        "six_year_date": six_year.isoformat() if six_year else None, "days_to_six_year": days_until(six_year),
        "green_card": {"category": category, "country_of_birth": imm.get("country_of_birth"), "priority_date": pd_date.isoformat() if pd_date else None,
                       "perm_filed": str(perm_filed or ""), "i140_approved": str(i140_ok or ""), "i485_filed": str(i485_filed or "")},
        "extensions": {"one_year_ac21_106a": ext_1yr, "three_year_ac21_104c": ext_3yr},
        "i140_withdrawal_proof": i140_vested, "ac21_204j_portability": ac21_204j,
        "switch_risk": risk, "notes": notes, "if_you_switch": switch, "assumptions": assumptions,
        "disclaimer": "Planning arithmetic on public rules, not legal advice. Confirm with an immigration attorney before acting.",
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    e = sub.add_parser("employer"); e.add_argument("name", nargs="+"); e.add_argument("--title")
    c = sub.add_parser("compare"); c.add_argument("names", nargs="+"); c.add_argument("--title")
    t = sub.add_parser("timeline"); t.add_argument("--file", default=str(me_dir() / "immigration.yaml")); t.add_argument("--today")
    ti = sub.add_parser("title"); ti.add_argument("title", nargs="+"); ti.add_argument("--top", type=int, default=25); ti.add_argument("--companies")
    a = ap.parse_args(argv)
    if a.cmd == "title":
        r = by_title(" ".join(a.title), a.top, [c.strip() for c in a.companies.split(",")] if a.companies else None)
        print(f"'{r['title']}' (family: {r['title_family']}): {r['employers']} employers with 3+ certified H-1B filings")
        if r["market"]:
            m = r["market"]
            print(f"market: n={m['n']}  p25 {m['p25']:,}  p50 {m['p50']:,}  p75 {m['p75']:,}")
        for x in r["top"]:
            print(f"  {x['filings']:>5}  {x['employer'][:40]:<40} p50 {x['p50']:>9,}  (p25 {x['p25']:,} / p75 {x['p75']:,})")
        if r["similar_titles"]:
            print("similar titles in the data: " + "; ".join(r["similar_titles"]))
        return 0
    if a.cmd == "employer":
        print(json.dumps(employer(" ".join(a.name), a.title), indent=1))
    elif a.cmd == "compare":
        rows = [employer(n, a.title) for n in a.names]
        print(f"{'Company':<22} {'H-1B (15-*)':>11} {'PERM cases':>10} {'certified':>9} {'median days':>11}  verdict")
        for r in rows:
            p = r["perm"]
            print(f"{r['company'][:22]:<22} {r['h1b']['computer_occupations']:>11} {p['cases']:>10} {str(p['certified_rate'] or '-'):>9} {str(p['median_days_to_decision'] or '-'):>11}  {r['verdict']}")
    else:
        import yaml
        path = Path(a.file)
        if not path.exists():
            print(f"No {path}: copy me.example/immigration.yaml and fill in your dates (/visa walks you through it).", file=sys.stderr)
            return 2
        imm = yaml.safe_load(path.read_text()) or {}
        print(json.dumps(timeline(imm, _d(a.today) or date.today()), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
