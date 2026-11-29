#!/usr/bin/env python3
"""Rejection learning: what stage you lose at, why, and what to change in /rank and in prep.

    python tools/insights/rejections.py log <key> --stage screen|recruiter|interview|final|no-response|application
                                       [--reason "…"] [--feedback "their words"] [--round decomposition]
    python tools/insights/rejections.py review [--json]

`log` appends to me/state/rejections.csv (the tracker row moves to Rejected separately, via /outcome).
`review` looks for patterns across rejections joined with the tracker:
- where in the funnel you lose most, and how that compares with how far your applications get;
- calibration: rejection rate by fit band (if 75+ roles fail as often as 60-74, the scoring is off);
- interview rounds that recur in rejections, joined with your mock scores for that round type;
- recurring words in reasons and feedback.
Writes me/state/calibration.json, which /rank reads to adjust its bar and say why.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

FIELDS = ["date", "key", "company", "role", "fit", "source", "stage", "round", "reason", "feedback"]
STAGES = ["application", "no-response", "recruiter", "screen", "interview", "final"]
STOP = set("the a an and or to of in for on with we you your our not was were is are be been this that it as at by from have has had more than they their role team".split())


def _csv(p: Path) -> list[dict]:
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def log(me: Path, key: str, stage: str, reason: str = "", feedback: str = "", round_: str = "") -> dict:
    row = next((r for r in tracker.read(me / "state" / "applications.csv") if r["Key"] == key), {})
    rec = {"date": date.today().isoformat(), "key": key, "company": row.get("Company", ""), "role": row.get("Role", ""), "fit": row.get("Fit", ""),
           "source": row.get("Source", ""), "stage": stage, "round": round_, "reason": reason, "feedback": feedback}
    p = me / "state" / "rejections.csv"
    p.parent.mkdir(parents=True, exist_ok=True)
    new = not p.exists()
    with p.open("a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow({k: tracker.safe_cell(v) for k, v in rec.items()})
    return rec


def band(fit: str) -> str:
    try:
        f = float(fit)
    except (TypeError, ValueError):
        return "unscored"
    return "75+" if f >= 75 else "60-74" if f >= 60 else "<60"


def review(me: Path) -> dict:
    rej = _csv(me / "state" / "rejections.csv")
    apps = [r for r in tracker.read(me / "state" / "applications.csv") if r.get("Applied on")]
    n_apps = len(apps)
    by_stage = Counter(r["stage"] for r in rej)
    fit_total = Counter(band(r.get("Fit", "")) for r in apps)
    fit_rej = Counter(band(r.get("fit", "")) for r in rej)
    calib = {b: {"applied": fit_total[b], "rejected": fit_rej[b], "rate": round(fit_rej[b] / fit_total[b], 2) if fit_total[b] else None} for b in ("75+", "60-74", "<60", "unscored")}
    findings: list[str] = []
    hi, mid = calib["75+"], calib["60-74"]
    adjust = {}
    if hi["applied"] >= 8 and mid["applied"] >= 8 and hi["rate"] is not None and mid["rate"] is not None and hi["rate"] >= mid["rate"] - 0.05:
        findings.append(f"75+ roles are rejected about as often as 60-74 ({hi['rate']:.0%} vs {mid['rate']:.0%}): the fit score isn't separating; tighten skills and experience scoring in /rank.")
        adjust["note"] = "fit scores aren't predicting outcomes: weigh hard requirements more"
    if mid["applied"] >= 8 and mid["rate"] is not None and mid["rate"] >= 0.9:
        findings.append(f"Almost every 60-74 application is rejected ({mid['rate']:.0%}): raise the apply bar to 70.")
        adjust["apply_bar"] = 70
    early = by_stage["application"] + by_stage["no-response"]
    if rej and early / len(rej) >= 0.7 and len(rej) >= 6:
        findings.append("Most losses happen before any human conversation: the CV and targeting are the bottleneck (ATS check, referrals, applying earlier), not interviewing.")
    late = by_stage["interview"] + by_stage["final"]
    if rej and late / len(rej) >= 0.4 and len(rej) >= 4:
        findings.append("A large share of losses are at interviews: shift time from applications to /mock on the rounds below.")
    rounds = Counter(r["round"] for r in rej if r.get("round"))
    mocks = _csv(me / "interviews" / "mocks.csv")
    weak = []
    for rd, n in rounds.most_common(3):
        scores = [float(m["score"]) for m in mocks if m["type"] == rd]
        weak.append({"round": rd, "rejections": n, "mocks": len(scores), "avg_mock": round(sum(scores) / len(scores), 2) if scores else None})
        if not scores or sum(scores) / len(scores) < 3:
            findings.append(f"Rejected after {n} {rd} round(s), and your {rd} mocks {'average ' + format(sum(scores) / len(scores), '.1f') if scores else 'are none'}: make it the next /mock focus.")
    words = Counter(w for r in rej for w in re.findall(r"[a-z][a-z-]{3,}", f"{r.get('reason', '')} {r.get('feedback', '')}".lower()) if w not in STOP)
    themes = [w for w, n in words.most_common(8) if n >= 2]
    if themes:
        findings.append("Recurring words in reasons and feedback: " + ", ".join(themes) + ".")
    res = {"rejections": len(rej), "applications": n_apps, "by_stage": dict(by_stage), "calibration": calib, "weak_rounds": weak, "themes": themes,
           "findings": findings or (["Not enough rejections yet to see a pattern (needs about 6)."] if len(rej) < 6 else ["No clear pattern."]), "adjust": adjust}
    (me / "state").mkdir(parents=True, exist_ok=True)
    (me / "state" / "calibration.json").write_text(json.dumps({"updated": date.today().isoformat(), **adjust, "findings": res["findings"]}, indent=1))
    return res


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    lg = sub.add_parser("log"); lg.add_argument("key"); lg.add_argument("--stage", required=True, choices=STAGES)
    lg.add_argument("--reason", default=""); lg.add_argument("--feedback", default=""); lg.add_argument("--round", default="")
    rv = sub.add_parser("review"); rv.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    if a.cmd == "log":
        print(json.dumps(log(a.me, a.key, a.stage, a.reason, a.feedback, a.round)))
        return 0
    r = review(a.me)
    if a.json:
        print(json.dumps(r, indent=1))
        return 0
    print(f"{r['rejections']} rejections across {r['applications']} applications. By stage: " + ", ".join(f"{k} {v}" for k, v in r["by_stage"].items()))
    for b, c in r["calibration"].items():
        if c["applied"]:
            print(f"  fit {b:<9} applied {c['applied']:<3} rejected {c['rejected']:<3} ({c['rate']:.0%})")
    for f in r["findings"]:
        print(f"- {f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
