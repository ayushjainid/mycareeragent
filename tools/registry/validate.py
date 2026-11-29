#!/usr/bin/env python3
"""Validate the shared company-board registry, and prepare contributions to it.

    python tools/registry/validate.py                         # check data/companies.csv (CI runs this)
    python tools/registry/validate.py --file me/companies.csv # check your own list
    python tools/registry/validate.py contribute              # rows in me/companies.csv that the shared list lacks

Rules: the header is fixed; vendor is one scout can read; the board id has that vendor's shape; no
company or board appears twice; domains are bare hostnames. `contribute` prints the new rows as CSV,
ready for /contribute to probe and open as a pull request.
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
sys.path.insert(0, str(ROOT / "tools"))
from common.names import normalize_company_name  # noqa: E402

HEADER = ["name", "ats_vendor", "ats_board", "domain", "ats_region", "aliases"]
SLUG = r"[A-Za-z0-9][A-Za-z0-9._-]{0,80}"
BOARD = {
    "greenhouse": SLUG, "lever": SLUG, "ashby": SLUG, "smartrecruiters": SLUG, "workable": SLUG, "recruitee": SLUG,
    "teamtailor": SLUG, "personio": SLUG, "bamboohr": SLUG, "breezy": SLUG, "rippling": SLUG,
    "workday": r"[a-z0-9-]+\.wd\d{1,3}\.myworkdayjobs\.com/[A-Za-z0-9_.-]+",   # tenant.wdN.myworkdayjobs.com/site
    "oracle": r"[a-z0-9.-]+\.oraclecloud\.com\|[A-Za-z0-9_]+",                # host|siteNumber
    "eightfold": r"[a-z0-9.-]+\.[a-z]{2,}\|[a-z0-9.-]+\.[a-z]{2,}",           # careers host|company domain
    "avature": r"https://[^\s,]+",                                          # careers URL
    "sitemap": r"https?://[^\s,]+",
    "amazon": r"[a-z]{2,}",
}


def check(rows: list[dict], header: list[str]) -> list[str]:
    errors: list[str] = []
    if header != HEADER:
        errors.append(f"header must be {','.join(HEADER)} (got {','.join(header)})")
    names: dict[str, int] = {}
    boards: dict[tuple[str, str], int] = {}
    for i, r in enumerate(rows, start=2):
        name, vendor, board = (r.get("name") or "").strip(), (r.get("ats_vendor") or "").strip(), (r.get("ats_board") or "").strip()
        if not name:
            errors.append(f"line {i}: empty name")
            continue
        if vendor not in BOARD:
            errors.append(f"line {i} {name}: unknown vendor {vendor!r} (known: {', '.join(sorted(BOARD))})")
        elif not re.fullmatch(BOARD[vendor], board):
            errors.append(f"line {i} {name}: board {board!r} doesn't look like a {vendor} board")
        dom = (r.get("domain") or "").strip()
        if dom and not re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}", dom):
            errors.append(f"line {i} {name}: domain should be a bare hostname like example.com (got {dom!r})")
        n = normalize_company_name(name)
        if n in names:
            errors.append(f"line {i} {name}: same company as line {names[n]}")
        names.setdefault(n, i)
        k = (vendor, board.lower())
        if board and k in boards:
            errors.append(f"line {i} {name}: same board as line {boards[k]}")
        boards.setdefault(k, i)
    return errors


def read(path: Path) -> tuple[list[str], list[dict]]:
    with path.open(newline="", encoding="utf-8") as f:
        rd = csv.DictReader(f)
        return list(rd.fieldnames or []), list(rd)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", nargs="?", default="check", choices=["check", "contribute"])
    ap.add_argument("--file", type=Path, default=ROOT / "data" / "companies.csv")
    ap.add_argument("--mine", type=Path, default=me_dir() / "companies.csv")
    a = ap.parse_args(argv)
    if a.cmd == "check":
        header, rows = read(a.file)
        errs = check(rows, header)
        for e in errs:
            print(e)
        print(f"{a.file.name}: {len(rows)} companies, {len(errs)} problem{'s' if len(errs) != 1 else ''}")
        return 1 if errs else 0
    _, shared = read(ROOT / "data" / "companies.csv")
    if not a.mine.exists():
        print(f"No {a.mine}", file=sys.stderr)
        return 2
    mh, mine = read(a.mine)
    known = {normalize_company_name(r["name"]) for r in shared} | {(r["ats_vendor"], r["ats_board"].lower()) for r in shared}
    new = [r for r in mine if normalize_company_name(r["name"]) not in known and (r.get("ats_vendor"), (r.get("ats_board") or "").lower()) not in known]
    errs = check(new, HEADER) if new else []
    w = csv.DictWriter(sys.stdout, fieldnames=HEADER, extrasaction="ignore")
    w.writeheader()
    for r in new:
        w.writerow({k: r.get(k, "") for k in HEADER})
    for e in errs:
        print(f"# {e}", file=sys.stderr)
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main())
