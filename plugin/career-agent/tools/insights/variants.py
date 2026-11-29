#!/usr/bin/env python3
"""Tailoring A/B log: which CV and letter choices go with replies.

    python tools/insights/variants.py record <key> --tags "headline:applied-ai,letter:yes,lead:genai,template:modern,length:2p"
    python tools/insights/variants.py compare [--min 20]

/apply records the choices it made for each application (me/applications/<key>/variant.json). `compare`
joins them with the tracker's outcomes and shows the reply and interview rate for each tag value. It
refuses to call a winner below --min applications per arm, because small samples mislead.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

REPLIED = set(tracker.RESPONDED)
INTERVIEW = {"Interviewing", "Offer", "Accepted"}


def record(me: Path, key: str, tags: dict[str, str]) -> Path:
    d = me / "applications" / key
    d.mkdir(parents=True, exist_ok=True)
    p = d / "variant.json"
    p.write_text(json.dumps({"key": key, "recorded": date.today().isoformat(), "tags": tags}, indent=1))
    return p


def parse_tags(s: str) -> dict[str, str]:
    out = {}
    for part in filter(None, (x.strip() for x in s.split(","))):
        k, _, v = part.partition(":")
        out[k.strip()] = v.strip() or "yes"
    return out


def wilson(k: int, n: int) -> tuple[float, float]:
    """95% interval for a rate: honest about how little a few applications say."""
    if n == 0:
        return (0.0, 1.0)
    z, p = 1.96, k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (round(max(0, c - h), 2), round(min(1, c + h), 2))


def compare(me: Path, minimum: int = 20) -> dict:
    rows = {r["Key"]: r for r in tracker.read(me / "state" / "applications.csv")}
    data = []
    for p in sorted((me / "applications").glob("*/variant.json")):
        v = json.loads(p.read_text())
        r = rows.get(v["key"])
        if r and r.get("Applied on"):
            data.append((v["tags"], r["Status"]))
    out: dict[str, dict] = {}
    for tags, _ in data:
        for k in tags:
            out.setdefault(k, {})
    for k in out:
        for tags, status in data:
            val = tags.get(k, "(none)")
            arm = out[k].setdefault(val, {"n": 0, "replies": 0, "interviews": 0})
            arm["n"] += 1
            arm["replies"] += status in REPLIED
            arm["interviews"] += status in INTERVIEW
        for arm in out[k].values():
            arm["reply_rate"] = round(arm["replies"] / arm["n"], 2)
            arm["reply_95"] = wilson(arm["replies"], arm["n"])
        arms = list(out[k].values())
        enough = len(arms) >= 2 and all(a["n"] >= minimum for a in arms)
        overlap = enough and max(a["reply_95"][0] for a in arms) <= min(a["reply_95"][1] for a in arms)
        out[k]["_verdict"] = ("not enough data yet" if not enough else "no clear difference" if overlap else
                              f"'{max(out[k], key=lambda x: out[k][x]['reply_rate'] if not x.startswith('_') else -1)}' does better")
    return {"applications": len(data), "minimum_per_arm": minimum, "tags": out}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    rc = sub.add_parser("record"); rc.add_argument("key"); rc.add_argument("--tags", required=True)
    cp = sub.add_parser("compare"); cp.add_argument("--min", type=int, default=20); cp.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    if a.cmd == "record":
        print(record(a.me, a.key, parse_tags(a.tags)))
        return 0
    r = compare(a.me, a.min)
    if a.json:
        print(json.dumps(r, indent=1))
        return 0
    print(f"{r['applications']} applications with a recorded variant")
    for k, arms in r["tags"].items():
        print(f"{k}: {arms['_verdict']}")
        for v, s in arms.items():
            if not v.startswith("_"):
                print(f"  {v:<20} n={s['n']:<4} replies {s['replies']} ({s['reply_rate']:.0%}, 95% {s['reply_95'][0]:.0%}-{s['reply_95'][1]:.0%})  interviews {s['interviews']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
