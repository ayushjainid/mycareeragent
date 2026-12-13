#!/usr/bin/env python3
"""The judged half of the ranking evals: compare the fit scores Claude gave the fixed postings in
evals/rank/postings/ (for the synthetic candidate in evals/rank/profile.md) with the expected bands.

    python tools/evals/rank_eval.py scores.json [--min 0.8]

scores.json: {"fde-good": 86, "fde-travel": 58, …}. Run /evals to produce it: Claude scores every posting
with the current evaluation.md and /rank instructions, without seeing expected.yaml. Exit code 1 if fewer
than --min of the postings land in their band, so instruction changes that drift get caught.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]


def compare(scores: dict, expected: list[dict]) -> dict:
    rows, ok = [], 0
    for c in expected:
        s = scores.get(c["id"])
        lo, hi = c["band"]
        hit = s is not None and lo <= float(s) <= hi
        ok += hit
        rows.append({"id": c["id"], "score": s, "band": [lo, hi], "ok": hit, "off_by": None if s is None or hit else (round(float(s) - (lo if float(s) < lo else hi)))})
    return {"in_band": ok, "total": len(expected), "rate": round(ok / max(1, len(expected)), 2), "rows": rows}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("scores", type=Path)
    ap.add_argument("--min", type=float, default=0.8)
    a = ap.parse_args(argv)
    r = compare(json.loads(a.scores.read_text()), yaml.safe_load((ROOT / "evals" / "rank" / "expected.yaml").read_text()))
    for x in r["rows"]:
        print(f"{'ok ' if x['ok'] else 'OFF'} {x['id']:<16} {x['score']!s:>5}  band {x['band'][0]}-{x['band'][1]}" + (f"  ({x['off_by']:+d})" if x["off_by"] else ""))
    print(f"{r['in_band']}/{r['total']} in band ({r['rate']:.0%})")
    return 0 if r["rate"] >= a.min else 1


if __name__ == "__main__":
    sys.exit(main())
