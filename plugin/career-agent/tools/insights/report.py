#!/usr/bin/env python3
"""Pipeline numbers from the tracker: what's working, by source, country, fit band and letter.

    python tools/insights/report.py [--weeks 1] [--json]

Reads me/state/applications.csv (the tracker's local record) and me/applications/*/ (to see which
applications had a cover letter). Rates are computed only over applications sent; anything resting on
fewer than 10 applications is marked as noisy.
"""
from __future__ import annotations

import argparse
import csv
import json
import statistics
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from tracker import RESPONDED  # noqa: E402

INTERVIEW = {"Interviewing", "Offer", "Accepted"}
SCREEN = {"Recruiter screen"} | INTERVIEW


def _d(s: str | None) -> date | None:
    try:
        return date.fromisoformat((s or "")[:10])
    except ValueError:
        return None


def load(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def had_letter(key: str, apps_dir: Path) -> bool:
    d = apps_dir / key
    return any(d.glob("cover-letter.*")) or (d / "letter.yaml").exists()


def fit_band(fit: str) -> str:
    try:
        f = int(float(fit))
    except ValueError:
        return "unscored"
    return "75+" if f >= 75 else "60-74" if f >= 60 else "<60"


def rates(rows: list[dict]) -> dict:
    sent = [r for r in rows if _d(r.get("Applied on"))]
    n = len(sent)
    reply = sum(r["Status"] in RESPONDED for r in sent)
    screen = sum(r["Status"] in SCREEN for r in sent)
    inter = sum(r["Status"] in INTERVIEW for r in sent)
    return {"sent": n, "replies": reply, "reply_rate": round(reply / n, 3) if n else None,
            "screens": screen, "screen_rate": round(screen / n, 3) if n else None,
            "interviews": inter, "interview_rate": round(inter / n, 3) if n else None, "noisy": n < 10}


def breakdown(rows: list[dict], key) -> dict[str, dict]:
    groups: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        groups[key(r) or "unknown"].append(r)
    return {k: rates(v) for k, v in sorted(groups.items(), key=lambda kv: -len(kv[1]))}


def report(rows: list[dict], apps_dir: Path, today: date, weeks: int = 1) -> dict:
    since = today - timedelta(weeks=weeks)
    sent = [r for r in rows if _d(r.get("Applied on"))]
    days_to_reply = [(_d(r["Last contact"]) - _d(r["Applied on"])).days for r in sent
                     if r["Status"] in RESPONDED and _d(r.get("Last contact")) and _d(r["Last contact"]) >= _d(r["Applied on"])]
    shortlisted_never_applied = [r for r in rows if r["Status"] == "Shortlisted" and not _d(r.get("Applied on"))]
    pipeline: dict[str, int] = defaultdict(int)
    for r in rows:
        pipeline[r["Status"] or "?"] += 1
    due = [r for r in rows if _d(r.get("Next action date")) and _d(r["Next action date"]) <= today
           and r["Status"] not in ("Rejected", "Withdrawn", "Accepted", "No response")]
    return {
        "today": today.isoformat(),
        "pipeline": dict(pipeline),
        "this_period": {"since": since.isoformat(), "sent": sum(1 for r in sent if _d(r["Applied on"]) >= since),
                        "replies": sum(1 for r in sent if r["Status"] in RESPONDED and (_d(r.get("Last contact")) or date.min) >= since)},
        "all_time": rates(rows),
        "median_days_to_reply": statistics.median(days_to_reply) if days_to_reply else None,
        "by_source": breakdown(sent, lambda r: r.get("Source")),
        "by_country": breakdown(sent, lambda r: r.get("Country")),
        "by_fit": breakdown(sent, lambda r: fit_band(r.get("Fit", ""))),
        "by_letter": breakdown(sent, lambda r: "with letter" if had_letter(r["Key"], apps_dir) else "no letter"),
        "shortlisted_not_applied": len(shortlisted_never_applied),
        "follow_ups_due": [{"key": r["Key"], "company": r["Company"], "role": r["Role"], "action": r.get("Next action"), "date": r.get("Next action date")} for r in due],
    }


def pct(x) -> str:
    return "–" if x is None else f"{x * 100:.0f}%"


def markdown(r: dict) -> str:
    a = r["all_time"]
    out = [f"**Pipeline** ({r['today']}): " + ", ".join(f"{k} {v}" for k, v in r["pipeline"].items()),
           f"**Since {r['this_period']['since']}:** {r['this_period']['sent']} sent, {r['this_period']['replies']} replies.",
           f"**All time:** {a['sent']} sent · reply {pct(a['reply_rate'])} · screen {pct(a['screen_rate'])} · interview {pct(a['interview_rate'])}"
           + (" (fewer than 10 sent: noisy)" if a["noisy"] else ""),
           f"Median days to a reply: {r['median_days_to_reply'] if r['median_days_to_reply'] is not None else '–'}", ""]
    for title, key in (("Source", "by_source"), ("Country", "by_country"), ("Fit band", "by_fit"), ("Cover letter", "by_letter")):
        out += [f"| {title} | Sent | Reply | Screen | Interview |", "|---|---|---|---|---|"]
        out += [f"| {k}{' *' if v['noisy'] else ''} | {v['sent']} | {pct(v['reply_rate'])} | {pct(v['screen_rate'])} | {pct(v['interview_rate'])} |" for k, v in r[key].items()]
        out.append("")
    out.append("`*` fewer than 10 applications: treat the rate as a hint, not a finding.")
    if r["shortlisted_not_applied"]:
        out.append(f"\n{r['shortlisted_not_applied']} shortlisted roles were never applied to.")
    if r["follow_ups_due"]:
        out.append("\n**Follow-ups due:** " + "; ".join(f"{f['company']} — {f['role']} ({f['action']})" for f in r["follow_ups_due"]))
    return "\n".join(out)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--file", default=str(me_dir() / "state" / "applications.csv"))
    ap.add_argument("--apps", default=str(me_dir() / "applications"))
    ap.add_argument("--weeks", type=int, default=1)
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    r = report(load(Path(a.file)), Path(a.apps), _d(a.today) or date.today(), a.weeks)
    print(json.dumps(r, indent=1) if a.json else markdown(r))
    return 0


if __name__ == "__main__":
    sys.exit(main())
