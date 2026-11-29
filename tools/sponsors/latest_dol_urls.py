#!/usr/bin/env python3
"""Print the newest OFLC LCA and PERM disclosure file URLs listed on the DOL performance page.

    python tools/sponsors/latest_dol_urls.py page.html        # from a saved page
    curl -s https://www.dol.gov/agencies/eta/foreign-labor/performance | python tools/sponsors/latest_dol_urls.py -

Output (shell-friendly): LCA_URL=<url> and one PERM_URL=<url> per PERM file of the newest release
(OFLC publishes separate files for the old and the new Form ETA-9089).
"""
from __future__ import annotations

import re
import sys
from urllib.parse import urljoin

BASE = "https://www.dol.gov/agencies/eta/foreign-labor/performance"
FILE = re.compile(r'href="([^"]*?((LCA|PERM)_Disclosure_Data[^"/]*?_FY(\d{4})(?:_Q(\d))?[^"/]*?\.xlsx))"', re.I)


def latest(html: str) -> dict[str, list[str]]:
    found: dict[str, list[tuple[tuple[int, int], str]]] = {"LCA": [], "PERM": []}
    for href, _name, kind, fy, q in FILE.findall(html):
        # An annual file (no quarter) is the full year, so it ranks as Q4.
        found[kind.upper()].append(((int(fy), int(q or 4)), urljoin(BASE, href)))
    out: dict[str, list[str]] = {}
    for kind, items in found.items():
        if not items:
            continue
        best = max(k for k, _ in items)
        out[kind] = sorted({u for k, u in items if k == best})
    return out


def main() -> int:
    src = sys.stdin.read() if len(sys.argv) < 2 or sys.argv[1] == "-" else open(sys.argv[1], encoding="utf-8").read()
    urls = latest(src)
    if not urls:
        print("no disclosure files found on the page", file=sys.stderr)
        return 1
    for u in urls.get("LCA", [])[:1]:
        print(f"LCA_URL={u}")
    for u in urls.get("PERM", []):
        print(f"PERM_URL={u}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
