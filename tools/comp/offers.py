#!/usr/bin/env python3
"""Compare job offers year by year, and benchmark them against public H-1B wage data.

    python tools/comp/offers.py compare [--file me/offers.yaml] [--json]
    python tools/comp/offers.py bench "Databricks" "Solutions Architect"

Each offer's value is computed per year for four years: base (with raises), target bonus, sign-on and
relocation in the years they're paid, equity by its vesting schedule, and benefits you put a number
on. Private-company equity is discounted for illiquidity (default 40%, your call per offer); options
are valued at (preferred price - strike) x shares. Everything it assumed is printed with the result.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "visa"))

YEARS = 4


def _f(v, default=0.0) -> float:
    try:
        return float(v)
    except (TypeError, ValueError):
        return default


def equity_by_year(eq: dict | None) -> tuple[list[float], list[str]]:
    """Equity value landing in each of the first four years, and the assumptions used."""
    notes: list[str] = []
    if not eq:
        return [0.0] * YEARS, notes
    kind = (eq.get("type") or "rsu").lower()
    if kind == "options":
        shares = _f(eq.get("shares"))
        spread = max(0.0, _f(eq.get("preferred_price") or eq.get("fmv")) - _f(eq.get("strike")))
        total = shares * spread
        notes.append(f"options valued at spread {spread:,.2f} x {shares:,.0f} shares")
    else:
        total = _f(eq.get("grant_value"))
        if not total and eq.get("shares") and eq.get("price"):
            total = _f(eq["shares"]) * _f(eq["price"])
    years = int(eq.get("vest_years") or 4)
    sched = eq.get("schedule") or [100 / years] * years
    if abs(sum(_f(x) for x in sched) - 100) > 0.5:
        notes.append(f"vesting schedule sums to {sum(_f(x) for x in sched):.0f}%, not 100%")
    per = [total * _f(p) / 100 for p in sched][:YEARS] + [0.0] * max(0, YEARS - len(sched))
    # Refreshers: a yearly grant vesting on the same schedule, starting the year after.
    refresh = _f(eq.get("annual_refresh"))
    if refresh:
        for start in range(1, YEARS):
            for i, p in enumerate(sched):
                if start + i < YEARS:
                    per[start + i] += refresh * _f(p) / 100
        notes.append(f"refresh grants of {refresh:,.0f}/yr assumed (not guaranteed unless written in the offer)")
    if eq.get("private"):
        disc = _f(eq.get("liquidity_discount_pct"), 40.0)
        per = [x * (1 - disc / 100) for x in per]
        notes.append(f"private-company equity discounted {disc:.0f}% for illiquidity and risk")
    growth = _f(eq.get("assumed_growth_pct"))
    if growth:
        per = [x * (1 + growth / 100) ** i for i, x in enumerate(per)]
        notes.append(f"share price assumed to grow {growth:.0f}%/yr (a guess; 0 is the honest default)")
    return per, notes


def value(o: dict) -> dict:
    notes: list[str] = []
    base0 = _f(o.get("base"))
    raise_pct = _f(o.get("annual_raise_pct"), 3.0)
    bonus_pct = _f(o.get("bonus_target_pct"))
    base = [base0 * (1 + raise_pct / 100) ** i for i in range(YEARS)]
    bonus = [b * bonus_pct / 100 for b in base]
    cash_once = [0.0] * YEARS
    cash_once[0] += _f(o.get("sign_on")) + _f(o.get("relocation"))
    cash_once[1] += _f(o.get("sign_on_year2"))
    eq, eq_notes = equity_by_year(o.get("equity"))
    benefits = [_f(o.get("benefits_value")) - _f(o.get("extra_costs"))] * YEARS
    years = [round(base[i] + bonus[i] + cash_once[i] + eq[i] + benefits[i]) for i in range(YEARS)]
    if raise_pct:
        notes.append(f"base raises of {raise_pct:.0f}%/yr assumed")
    if bonus_pct:
        notes.append(f"bonus at {bonus_pct:.0f}% target (actual payout varies)")
    notes += eq_notes
    return {
        "company": o.get("company"), "title": o.get("title"), "level": o.get("level"), "location": o.get("location"),
        "year1": years[0], "years": years, "four_year_avg": round(sum(years) / YEARS), "base": round(base0),
        "equity_year1": round(eq[0]), "deadline": o.get("deadline"), "assumptions": notes,
    }


def bench(company: str, title: str) -> dict:
    try:
        import visa
        e = visa.employer(company, title)
        return {"company": company, "title": title, "employer_wages": e["wages"], "market": e["market"]}
    except Exception as err:  # noqa: BLE001
        return {"company": company, "title": title, "error": str(err)}


def compare(doc: dict) -> dict:
    rows = [value(o) for o in doc.get("offers") or [] if (o.get("status") or "open") != "example"]
    cur = value(doc["current"]) if doc.get("current") else None
    target = _f((doc.get("target") or {}).get("total"))
    for r in rows:
        r["vs_current_year1"] = r["year1"] - cur["year1"] if cur else None
        r["vs_target_year1"] = r["year1"] - target if target else None
        b = bench(r["company"] or "", r["title"] or "")
        w = (b.get("employer_wages") or [None])[0]
        r["base_vs_h1b_wages"] = (f"base {r['base']:,} vs this employer's declared H-1B wages for '{w['title_family']}': "
                                  f"p25 {int(w['p25']):,} / p50 {int(w['p50']):,} / p75 {int(w['p75']):,} (n={w['n']})") if w else None
    rows.sort(key=lambda r: -r["four_year_avg"])
    return {"current": cur, "target_total": target or None, "offers": rows}


def table(res: dict) -> str:
    head = f"{'':<26}{'Year 1':>11}{'Year 2':>11}{'Year 3':>11}{'Year 4':>11}{'4-yr avg':>11}"
    lines = [head, "-" * len(head)]
    for r in ([res["current"]] if res["current"] else []) + res["offers"]:
        name = f"{r['company'] or '?'}{' (now)' if r is res['current'] else ''}"[:25]
        lines.append(f"{name:<26}" + "".join(f"{y:>11,}" for y in r["years"]) + f"{r['four_year_avg']:>11,}")
    return "\n".join(lines)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("compare"); c.add_argument("--file", default=str(me_dir() / "offers.yaml")); c.add_argument("--json", action="store_true")
    b = sub.add_parser("bench"); b.add_argument("company"); b.add_argument("title")
    a = ap.parse_args(argv)
    if a.cmd == "bench":
        print(json.dumps(bench(a.company, a.title), indent=1))
        return 0
    import yaml
    p = Path(a.file)
    if not p.exists():
        print(f"No {p}: copy me.example/offers.yaml (/offer walks you through it).", file=sys.stderr)
        return 2
    res = compare(yaml.safe_load(p.read_text()) or {})
    if a.json:
        print(json.dumps(res, indent=1))
    else:
        print(table(res))
        for r in res["offers"]:
            print(f"\n{r['company']}: " + "; ".join(r["assumptions"] or ["no assumptions"]))
            if r["base_vs_h1b_wages"]:
                print(f"  {r['base_vs_h1b_wages']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
