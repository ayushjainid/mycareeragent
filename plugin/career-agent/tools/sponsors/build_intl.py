#!/usr/bin/env python3
"""Refresh the UK, Canada and Ireland rows of data/sponsors/sponsors.csv from the governments' own files.

    python tools/sponsors/build_intl.py --uk Worker_and_Temporary_Worker.csv
    python tools/sponsors/build_intl.py --ca tfwp_positive_lmia_employers.csv --ie permits_by_company.xlsx

Sources (download the latest file by hand or with .github/workflows/refresh-intl-data.yml):
- GB: Home Office "Register of licensed sponsors: workers" (gov.uk). No counts: 1 per sponsor on the routes
  in --uk-routes (default: Skilled Worker, Scale-up, Global Business Mobility).
- CA: ESDC "Positive Labour Market Impact Assessment (LMIA) employers list" (open.canada.ca). Approved
  positions, IT occupations only (NOC codes starting 212 by default, --ca-noc).
- IE: DETE "Employment permits issued to companies" (enterprise.gov.ie). Permits issued, all sectors.

Headers vary between releases and languages; columns are found by name. Only the given countries' rows
are replaced; everything else in sponsors.csv is kept.
"""
from __future__ import annotations

import argparse
import csv
import io
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.names import normalize_company_name  # noqa: E402

OUT = ROOT / "data" / "sponsors" / "sponsors.csv"


def read_table(path: Path) -> tuple[list[str], list[list[str]]]:
    """Header and rows from a CSV (any common encoding) or the first sheet of an .xlsx, skipping title rows."""
    if path.suffix.lower() in (".xlsx", ".xls"):
        import openpyxl
        ws = openpyxl.load_workbook(path, read_only=True, data_only=True).worksheets[0]
        rows = [["" if c is None else str(c).strip() for c in r] for r in ws.iter_rows(values_only=True)]
    else:
        raw = path.read_bytes()
        for enc in ("utf-8-sig", "cp1252", "latin-1"):
            try:
                text = raw.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        rows = [[c.strip() for c in r] for r in csv.reader(io.StringIO(text))]
    # The header is the first row with at least 3 non-empty cells that names an employer/organisation column.
    for i, r in enumerate(rows[:30]):
        if sum(1 for c in r if c) >= 3 and any(re.search(r"employer|organi[sz]ation|company", c, re.I) for c in r):
            return [c.lower() for c in r], [x for x in rows[i + 1:] if any(x)]
    raise SystemExit(f"{path.name}: no header row naming the employer column")


def col(header: list[str], *patterns: str, required: bool = True) -> int | None:
    for p in patterns:
        for i, h in enumerate(header):
            if re.search(p, h, re.I):
                return i
    if required:
        raise SystemExit(f"no column matching {patterns} in header {header[:10]}")
    return None


def _num(s: str) -> int:
    s = re.sub(r"[^\d.]", "", str(s))
    try:
        return int(float(s)) if s else 0
    except ValueError:
        return 0


def uk(path: Path, routes: list[str]) -> dict[str, tuple[str, int]]:
    h, rows = read_table(path)
    ci, ri = col(h, r"organi[sz]ation name", r"organi[sz]ation"), col(h, r"^route", r"route")
    out: dict[str, tuple[str, int]] = {}
    for r in rows:
        name, route = r[ci] if ci < len(r) else "", r[ri] if ri < len(r) else ""
        if name and any(x.lower() in route.lower() for x in routes):
            out[normalize_company_name(name)] = (name, 1)
    return out


def ca(path: Path, noc_prefix: str) -> dict[str, tuple[str, int]]:
    h, rows = read_table(path)
    ei, oi = col(h, r"^employer", r"employer"), col(h, r"occupation", r"noc")
    pi = col(h, r"approved positions", r"positions", r"postes")
    tot: dict[str, int] = defaultdict(int)
    names: dict[str, str] = {}
    for r in rows:
        if max(ei, oi, pi) >= len(r):
            continue
        occ = r[oi]
        m = re.match(r"\s*(\d{4,5})", occ)
        if not m or not m.group(1).startswith(noc_prefix) or not r[ei]:
            continue
        n = normalize_company_name(r[ei])
        tot[n] += _num(r[pi])
        names.setdefault(n, r[ei])
    return {n: (names[n], v) for n, v in tot.items() if v > 0}


def ie(path: Path) -> dict[str, tuple[str, int]]:
    h, rows = read_table(path)
    ei = col(h, r"employer", r"company")
    ti = col(h, r"^total", r"total", r"number of permits", r"permits", required=False)
    tot: dict[str, int] = defaultdict(int)
    names: dict[str, str] = {}
    for r in rows:
        if ei >= len(r) or not r[ei] or re.match(r"(?i)total", r[ei]):
            continue
        n = normalize_company_name(r[ei])
        if ti is not None and ti < len(r):
            v = _num(r[ti])
        else:  # monthly columns: add up every numeric cell after the name
            v = sum(_num(c) for c in r[ei + 1:])
        tot[n] += v
        names.setdefault(n, r[ei])
    return {n: (names[n], v) for n, v in tot.items() if v > 0}


def merge(out: Path, country: str, rows: dict[str, tuple[str, int]]) -> int:
    existing = list(csv.DictReader(out.open(newline="", encoding="utf-8"))) if out.exists() else []
    kept = [r for r in existing if r["country"] != country]
    new = [{"country": country, "employer_norm": n, "employer_name": name, "filings": v} for n, (name, v) in sorted(rows.items())]
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["country", "employer_norm", "employer_name", "filings"])
        w.writeheader()
        w.writerows(sorted(kept + new, key=lambda r: (r["country"], r["employer_norm"])))
    return len(new)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--uk", type=Path); ap.add_argument("--ca", type=Path); ap.add_argument("--ie", type=Path)
    ap.add_argument("--uk-routes", default="Skilled Worker,Scale-up,Global Business Mobility")
    ap.add_argument("--ca-noc", default="212")
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--min", type=int, default=50, help="refuse to replace a country with fewer rows than this (a broken download)")
    a = ap.parse_args(argv)
    if not (a.uk or a.ca or a.ie):
        ap.error("give at least one of --uk, --ca, --ie")
    for country, path, fn in (("GB", a.uk, lambda p: uk(p, [x.strip() for x in a.uk_routes.split(",")])), ("CA", a.ca, lambda p: ca(p, a.ca_noc)), ("IE", a.ie, ie)):
        if not path:
            continue
        rows = fn(path)
        if len(rows) < a.min:
            sys.exit(f"{country}: only {len(rows)} employers parsed from {path.name}; not replacing (check the file, or lower --min)")
        print(f"{country}: {merge(a.out, country, rows)} employers from {path.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
