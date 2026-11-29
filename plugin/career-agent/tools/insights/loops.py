#!/usr/bin/env python3
"""Interview loop maps: what each company's process looks like (data/loops/, me/research/loops/).

    python tools/insights/loops.py list
    python tools/insights/loops.py show "Databricks" [--role "forward deployed"]
    python tools/insights/loops.py validate

Personal research (me/research/loops/) shadows the shared file for the same company and role.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

REQ = {"company", "role_family", "as_of", "confidence", "sources", "stages"}
STAGE_REQ = {"name", "format", "grades"}


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def load(me: Path) -> list[dict]:
    found: dict[tuple, dict] = {}
    for d, origin in ((ROOT / "data" / "loops", "shared"), (me / "research" / "loops", "yours")):
        if d.exists():
            for p in sorted(d.glob("*.yaml")):
                x = yaml.safe_load(p.read_text()) or {}
                x["_origin"], x["_file"] = origin, str(p)
                found[(slug(str(x.get("company", ""))), slug(str(x.get("role_family", ""))))] = x
    return list(found.values())


def validate(x: dict) -> list[str]:
    name = f"{x.get('company', '?')} / {x.get('role_family', '?')}"
    errs = [f"{name}: missing {sorted(REQ - set(x))}"] if REQ - set(x) else []
    if x.get("confidence") not in ("official", "mixed", "reported"):
        errs.append(f"{name}: confidence must be official, mixed or reported")
    for s in x.get("sources") or []:
        if not str(s.get("url", "")).startswith("https://"):
            errs.append(f"{name}: every source needs an https url")
    for st in x.get("stages") or []:
        if STAGE_REQ - set(st):
            errs.append(f"{name}: stage {st.get('name', '?')} missing {sorted(STAGE_REQ - set(st))}")
    return errs


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list"); sub.add_parser("validate")
    sh = sub.add_parser("show"); sh.add_argument("company"); sh.add_argument("--role")
    a = ap.parse_args(argv)
    items = load(a.me)
    if a.cmd == "validate":
        errs = [e for x in items for e in validate(x)]
        print("\n".join(errs) or f"{len(items)} loop maps ok")
        return 1 if errs else 0
    if a.cmd == "list":
        for x in items:
            print(f"{x['company']:<22} {x['role_family']:<30} {x['confidence']:<9} {x['as_of']}  ({x['_origin']})")
        return 0
    hits = [x for x in items if slug(a.company) in slug(str(x["company"])) and (not a.role or slug(a.role) in slug(str(x["role_family"])))]
    if not hits:
        print(f"No loop map for {a.company}: run /loop {a.company} to research one.")
        return 1
    for x in hits:
        print(f"# {x['company']}: {x['role_family']} ({x['confidence']}, as of {x['as_of']}, {x['_origin']})")
        if x.get("typical_weeks"):
            print(f"Typical length: {x['typical_weeks']} weeks")
        for i, st in enumerate(x["stages"], 1):
            print(f"{i}. {st['name']} — {st['format']}; grades {', '.join(st['grades'])}" + (f"\n   prep: {st['prep']}" if st.get("prep") else ""))
        if x.get("notes"):
            print(f"Notes: {x['notes']}")
        print("Sources: " + "; ".join(s["url"] for s in x["sources"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
