#!/usr/bin/env python3
"""Build the US sponsor, green-card and pay files from the Department of Labor's public disclosure data.

Source: https://www.dol.gov/agencies/eta/foreign-labor/performance (OFLC, quarterly .xlsx files)
  LCA file  (H-1B, H-1B1, E-3): one row per Labor Condition Application
  PERM file (Form ETA-9089):    one row per permanent labor certification case

Writes, under --out (default data/sponsors):
  us_lca.csv     employer_norm, employer_name, filings, certified, computer_filings, wage_levels, period_start, period_end
  us_perm.csv    employer_norm, employer_name, cases, certified, denied, withdrawn, computer_cases, median_days, period_start, period_end
  us_wages.csv   employer_norm ("*" = whole market), title_family, n, p25, p50, p75, currency, period_end
and refreshes the US rows of sponsors.csv (H-1B filings for computer occupations, SOC 15-*), which /scout reads.

    python tools/sponsors/build_us.py --lca LCA_Disclosure_Data_FY2026_Q4.xlsx --perm PERM_Disclosure_Data_FY2026_Q4.xlsx

OFLC layouts change between years, so columns are found from alias lists; a missing required column
fails loudly and lists what it saw. Wages are what employers declared on certified H-1B LCAs: base pay
only, no bonus or equity. Employer/title groups with fewer than 3 filings are left out.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common.names import normalize_company_name  # noqa: E402
from common.titles import title_family  # noqa: E402

LCA_COLUMNS = {
    "case_number": ["CASE_NUMBER"],
    "case_status": ["CASE_STATUS"],
    "decision_date": ["DECISION_DATE"],
    "received_date": ["RECEIVED_DATE", "CASE_SUBMITTED"],
    "visa_class": ["VISA_CLASS"],
    "employer_name": ["EMPLOYER_NAME", "EMPLOYER_BUSINESS_NAME"],
    "soc_code": ["SOC_CODE"],
    "wage_level": ["PW_WAGE_LEVEL", "PREVAILING_WAGE_LEVEL", "PW_WAGE_LEVEL_1"],
    "job_title": ["JOB_TITLE"],
    "wage_from": ["WAGE_RATE_OF_PAY_FROM", "WAGE_RATE_OF_PAY", "WAGE_FROM"],
    "wage_unit": ["WAGE_UNIT_OF_PAY", "WAGE_UNIT"],
}
LCA_REQUIRED = {"case_status", "employer_name", "visa_class"}

PERM_COLUMNS = {
    "case_number": ["CASE_NUMBER"],
    "case_status": ["CASE_STATUS"],
    "decision_date": ["DECISION_DATE"],
    "received_date": ["RECEIVED_DATE"],
    "employer_name": ["EMP_BUSINESS_NAME", "EMPLOYER_NAME", "EMPLOYER_BUSINESS_NAME"],
    "soc_code": ["PWD_SOC_CODE", "PW_SOC_CODE", "SOC_CODE", "JOB_OPP_SOC_CODE"],
    "job_title": ["JOB_TITLE", "JOB_INFO_JOB_TITLE", "JOB_OPP_TITLE", "PWD_JOB_TITLE", "PW_JOB_TITLE"],
}
PERM_REQUIRED = {"case_status", "employer_name"}

PER_YEAR = {"year": 1, "month": 12, "bi-weekly": 26, "biweekly": 26, "week": 52, "hour": 2080}
MIN_EMPLOYER, MIN_MARKET = 3, 10


class LayoutError(ValueError):
    pass


def read_header(path: Path) -> list[str]:
    if path.suffix.lower() == ".csv":
        with path.open(newline="", encoding="utf-8-sig") as f:
            return [h.strip() for h in next(csv.reader(f))]
    from openpyxl import load_workbook
    wb = load_workbook(path, read_only=True)
    try:
        first = next(wb.worksheets[0].iter_rows(min_row=1, max_row=1, values_only=True))
    finally:
        wb.close()
    return [str(h).strip() if h is not None else "" for h in first]


def resolve(header: list[str], spec: dict[str, list[str]], required: set[str], label: str) -> dict[str, str]:
    upper = {h.upper(): h for h in header}
    found: dict[str, str] = {}  # first alias wins
    for k, aliases in spec.items():
        for a in aliases:
            if a in upper:
                found[k] = upper[a]
                break
    missing = required - found.keys()
    if missing:
        raise LayoutError(f"{label}: missing columns {sorted(missing)}. Saw: {', '.join(header[:60])}")
    return found


def load(path: Path, spec, required, label):
    import pandas as pd
    cols = resolve(read_header(path), spec, required, label)
    if path.suffix.lower() == ".csv":
        df = pd.read_csv(path, usecols=list(cols.values()), dtype=str, encoding="utf-8-sig")
    else:
        df = pd.read_excel(path, usecols=list(cols.values()), dtype=str, engine="openpyxl")
    df = df.rename(columns={v: k for k, v in cols.items()})
    for k in spec:
        if k not in df.columns:
            df[k] = None
    df["employer_norm"] = df["employer_name"].fillna("").map(normalize_company_name)
    df["status"] = df["case_status"].fillna("").str.upper().str.strip()
    df["soc"] = df["soc_code"].fillna("").str.strip().str[:7]
    return df[df["employer_norm"] != ""]


def dedupe(df):
    """Cumulative and quarterly files overlap: keep one row per case number (the latest decision)."""
    if "case_number" not in df or df["case_number"].isna().all():
        return df
    import pandas as pd
    df = df.assign(_d=pd.to_datetime(df["decision_date"], errors="coerce")).sort_values("_d")
    with_id = df[df["case_number"].notna()].drop_duplicates("case_number", keep="last")
    return pd.concat([with_id, df[df["case_number"].isna()]], ignore_index=True).drop(columns="_d")


def _period(dates) -> tuple[str | None, str | None]:
    import pandas as pd
    d = pd.to_datetime(dates, errors="coerce").dropna()
    return (d.min().date().isoformat(), d.max().date().isoformat()) if not d.empty else (None, None)


def _level(s: object) -> str | None:
    v = str(s or "").strip().upper().replace("LEVEL", "").strip()
    return v if v in {"I", "II", "III", "IV"} else None


def annualise(amount: object, unit: object) -> float | None:
    s = re.sub(r"[^0-9.]", "", str(amount or ""))
    try:
        a = float(s)
    except ValueError:
        return None
    f = PER_YEAR.get(str(unit or "").strip().lower())
    if not a or f is None:
        return None
    y = a * f
    return y if 15_000 <= y <= 2_000_000 else None


def summarise_lca(df) -> list[dict]:
    df = df[df["visa_class"].fillna("").str.upper().str.strip() == "H-1B"]
    rows = []
    for norm, g in df.groupby("employer_norm", sort=True):
        start, end = _period(g["decision_date"])
        levels = Counter(x for x in g["wage_level"].map(_level) if isinstance(x, str))
        rows.append({
            "employer_norm": norm, "employer_name": g["employer_name"].mode().iat[0],
            "filings": len(g), "certified": int(g["status"].str.startswith("CERTIFIED").sum()),
            "computer_filings": int(g["soc"].str.startswith("15-").sum()),
            "wage_levels": json.dumps(dict(sorted(levels.items()))) if levels else "",
            "period_start": start, "period_end": end,
        })
    return rows


def summarise_perm(df) -> list[dict]:
    import pandas as pd
    rows = []
    days = (pd.to_datetime(df["decision_date"], errors="coerce") - pd.to_datetime(df["received_date"], errors="coerce")).dt.days
    df = df.assign(days=days)
    for norm, g in df.groupby("employer_norm", sort=True):
        start, end = _period(g["decision_date"])
        d = g["days"].dropna()
        rows.append({
            "employer_norm": norm, "employer_name": g["employer_name"].mode().iat[0],
            "cases": len(g), "certified": int(g["status"].str.startswith("CERTIFIED").sum()),
            "denied": int((g["status"] == "DENIED").sum()), "withdrawn": int((g["status"] == "WITHDRAWN").sum()),
            "computer_cases": int(g["soc"].str.startswith("15-").sum()),
            "median_days": int(d.median()) if not d.empty else "",
            "period_start": start, "period_end": end,
        })
    return rows


def role_kind(title: str, _cache: list = []) -> str:
    """The kind of role (data/title_families.json, shared with the job finder): forward-deployed, solutions, ml-ai, ..."""
    import json
    import re
    if not _cache:
        spec = json.loads((Path(__file__).resolve().parents[2] / "data" / "title_families.json").read_text())
        _cache.extend((n, re.compile(rx, re.I)) for n, rx in spec["families"])
    for n, rx in _cache:
        if rx.search(title or ""):
            return n
    return "other"


def summarise_perm_family(df) -> list[dict]:
    """PERM cases per employer per kind of role, so 'sponsors green cards' can mean 'for roles like this one'."""
    if "job_title" not in df.columns or df["job_title"].notna().sum() == 0:
        return []
    df = df.assign(family=df["job_title"].fillna("").astype(str).map(role_kind))
    rows = []
    for (norm, fam), g in df.groupby(["employer_norm", "family"], sort=True):
        rows.append({"employer_norm": norm, "family": fam, "cases": len(g), "certified": int(g["status"].str.startswith("CERTIFIED").sum())})
    return rows


def summarise_wages(df) -> list[dict]:
    import pandas as pd
    df = df[(df["visa_class"].fillna("").str.upper().str.strip() == "H-1B") & df["status"].str.startswith("CERTIFIED")].copy()
    df["annual"] = [annualise(a, u) for a, u in zip(df["wage_from"], df["wage_unit"])]
    df["family"] = df["job_title"].fillna("").map(title_family)
    df = df[df["annual"].notna() & (df["family"] != "")]
    _, end = _period(df["decision_date"])

    def row(emp, fam, v):
        q = v.quantile([0.25, 0.5, 0.75])
        return {"employer_norm": emp, "title_family": fam, "n": len(v), "p25": round(q.loc[0.25]), "p50": round(q.loc[0.5]),
                "p75": round(q.loc[0.75]), "currency": "USD", "period_end": end}

    out = [row(e, f, g["annual"]) for (e, f), g in df.groupby(["employer_norm", "family"], sort=True) if len(g) >= MIN_EMPLOYER]
    out += [row("*", f, g["annual"]) for f, g in df.groupby("family", sort=True) if len(g) >= MIN_MARKET]
    return out


def write(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        if not rows:
            return
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def refresh_sponsors(sponsors: Path, lca_rows: list[dict]) -> int:
    """Replace the US rows of sponsors.csv (country, employer_norm, employer_name, filings) with this LCA file's."""
    keep = []
    if sponsors.exists():
        with sponsors.open(newline="", encoding="utf-8") as f:
            keep = [r for r in csv.DictReader(f) if r["country"] != "US"]
    us = [{"country": "US", "employer_norm": r["employer_norm"], "employer_name": r["employer_name"], "filings": r["computer_filings"]}
          for r in lca_rows if int(r["computer_filings"]) > 0]
    us.sort(key=lambda r: -int(r["filings"]))
    write(sponsors, us + keep)
    return len(us)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lca", type=Path, action="append", default=[], help="repeatable: every quarterly file of the fiscal year")
    ap.add_argument("--perm", type=Path, action="append", default=[], help="repeatable: OFLC publishes old- and new-form PERM files")
    ap.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[2] / "data" / "sponsors")
    a = ap.parse_args(argv)
    if not a.lca and not a.perm:
        ap.error("give --lca and/or --perm")
    if a.lca:
        import pandas as pd
        df = dedupe(pd.concat([load(p, LCA_COLUMNS, LCA_REQUIRED, f"LCA file {p.name}") for p in a.lca], ignore_index=True))
        lca = summarise_lca(df)
        write(a.out / "us_lca.csv", lca)
        n = refresh_sponsors(a.out / "sponsors.csv", lca)
        print(f"LCA ({', '.join(p.name for p in a.lca)}): {len(df)} cases -> {len(lca)} employers; {n} with computer-occupation H-1B filings")
        try:
            wages = summarise_wages(df)
            write(a.out / "us_wages.csv", wages)
            print(f"  wages: {len(wages)} employer/title rows")
        except KeyError as e:
            print(f"  wages skipped: layout has no {e}")
    if a.perm:
        import pandas as pd
        frames = [load(p, PERM_COLUMNS, PERM_REQUIRED, f"PERM file {p.name}") for p in a.perm]
        df = dedupe(pd.concat(frames, ignore_index=True))
        perm = summarise_perm(df)
        write(a.out / "us_perm.csv", perm)
        print(f"PERM ({', '.join(p.name for p in a.perm)}): {len(df)} cases -> {len(perm)} employers")
        fam = summarise_perm_family(df)
        if fam:
            write(a.out / "us_perm_family.csv", fam)
            print(f"  by kind of role: {len(fam)} employer-kind rows")
        else:
            print("  by kind of role: skipped (no job-title column in this layout)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
