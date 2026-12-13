#!/usr/bin/env python3
"""Re-score when your profile changes: after a new resume or new preferences, put recent roles you
skipped or scored low back in front of /rank, because some may now clear the bar.

    python tools/insights/requeue.py [--days 30] [--below 70] [--json]

Takes roles from the last --days of candidate files that are still unapplied (status candidate, ranked
below --below, or skipped for fit), drops ones the tracker shows as closed, and writes
me/state/candidates-requeue-<date>.json in the same shape /rank reads. Run `scout recheck` first if you
want closed postings caught too.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402


def requeue(me: Path, days: int = 30, below: float = 70, today: date | None = None) -> dict:
    today = today or date.today()
    st = me / "state"
    seen = json.loads((st / "seen.json").read_text()) if (st / "seen.json").exists() else {}
    closed = set()
    for f in sorted(st.glob("recheck-*.json"))[-1:]:
        closed = {r["key"] for r in json.loads(f.read_text()).get("results") or [] if r.get("state") == "closed"}
    out: dict[str, dict] = {}
    cutoff = today - timedelta(days=days)
    for f in sorted(st.glob("candidates-*.json")) + sorted(st.glob("alert-candidates-*.json")):
        if "requeue" in f.name:
            continue
        stamp = f.stem.rsplit("candidates-", 1)[-1]
        try:
            if date.fromisoformat(stamp) < cutoff:
                continue
        except ValueError:
            continue
        for c in json.loads(f.read_text()).get("candidates") or []:
            s = seen.get(c["key"]) or {}
            status, score = s.get("status", "candidate"), s.get("score")
            if c["key"] in closed or status in ("applied", "gate-fail"):
                continue
            if status == "skipped" and "fit" not in (s.get("note") or "").lower() and s.get("note"):
                continue  # skipped for a reason other than fit (location, pay…): a new CV doesn't change that
            if status == "ranked" and score is not None and float(score) >= below:
                continue  # already good enough; it's on the shortlist
            out[c["key"]] = {**c, "requeued": {"was": status, "score": score, "from": f.name}}
    path = st / f"candidates-requeue-{today.isoformat()}.json"
    data = {"generated": today.isoformat(), "reason": "profile changed: re-score with the current CV and preferences", "candidates": list(out.values())}
    path.write_text(json.dumps(data, indent=1))
    return {"wrote": str(path), "requeued": len(out)}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--below", type=float, default=70)
    ap.add_argument("--today")
    a = ap.parse_args(argv)
    print(json.dumps(requeue(a.me, a.days, a.below, date.fromisoformat(a.today) if a.today else None)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
