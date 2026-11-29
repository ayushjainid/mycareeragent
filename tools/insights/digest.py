#!/usr/bin/env python3
"""The weekly digest: one email-ready summary of the search, for /digest to put in Gmail as a draft.

    python tools/insights/digest.py [--days 7] > digest.json     {"subject", "text", "html"}

Collects: pipeline counts and the week's numbers (report.py), follow-ups due, new strong fits from
/rank that aren't in the tracker yet, watchlist alerts and hiring signals from the last N days.
"""
from __future__ import annotations

import argparse
import html
import json
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))
import report as rep  # noqa: E402


def _json(p: Path, default):
    try:
        return json.loads(p.read_text())
    except (OSError, ValueError):
        return default


def collect(me: Path, today: date, days: int) -> dict:
    state = me / "state"
    since = today - timedelta(days=days)
    rows = rep.load(state / "applications.csv")
    r = rep.report(rows, me / "applications", today, weeks=max(1, days // 7))
    tracked = {x["Key"] for x in rows}
    seen = _json(state / "seen.json", {})
    strong = [{"key": k, "company": v.get("company"), "title": v.get("title"), "score": v.get("score"), "url": v.get("url")}
              for k, v in seen.items() if (v.get("score") or 0) >= 75 and k not in tracked
              and (rep._d(v.get("first")) or date.min) >= since]
    alerts = []
    for p in sorted(state.glob("alerts-*.json")):
        if (rep._d(p.stem[7:]) or date.min) >= since:
            alerts += _json(p, [])
    signals = [s for s in (_json(state / "signals-latest.json", {}).get("signals") or []) if (rep._d(s.get("date")) or today) >= since]
    return {"report": r, "strong_fits": sorted(strong, key=lambda x: -(x["score"] or 0))[:10], "alerts": alerts[:15], "signals": signals[:8], "since": since.isoformat()}


def render(d: dict, today: date) -> dict:
    r = d["report"]
    a = r["all_time"]
    p = r["this_period"]
    subject = f"Job search, week of {today.isoformat()}: {p['sent']} sent, {p['replies']} replies, {len(r['follow_ups_due'])} follow-ups due"
    lines = [f"Since {d['since']}: {p['sent']} applications sent, {p['replies']} replies.",
             f"All time: {a['sent']} sent, reply rate {rep.pct(a['reply_rate'])}, interview rate {rep.pct(a['interview_rate'])}.",
             "Pipeline: " + ", ".join(f"{k} {v}" for k, v in r["pipeline"].items()), ""]
    sections: list[tuple[str, list[str]]] = [
        ("Follow-ups due", [f"{f['company']} — {f['role']}: {f['action']} ({f['date']})" for f in r["follow_ups_due"]]),
        ("New strong fits not yet tracked", [f"{s['score']} · {s['company']} — {s['title']} {s['url'] or ''}".strip() for s in d["strong_fits"]]),
        ("Watchlist: new roles", [f"{x['company']} — {x['title']} ({x.get('location') or x.get('remote')}) {x.get('url') or ''}".strip() for x in d["alerts"]]),
        ("Hiring signals", [f"{s['company']}: {s['title']} [{', '.join(s.get('categories', []))}] {s.get('link') or ''}".strip() for s in d["signals"]]),
    ]
    for title, items in sections:
        if items:
            lines += [title.upper(), *[f"- {i}" for i in items], ""]
    lines.append("Open Claude and say /report for the full breakdown, or /apply <link> to start one.")
    text = "\n".join(lines)
    h = ["<div style=\"font-family:Arial,sans-serif;font-size:14px;color:#1f2933;max-width:640px\">",
         f"<p><b>Since {html.escape(d['since'])}:</b> {p['sent']} sent, {p['replies']} replies.<br>"
         f"All time: {a['sent']} sent · reply {rep.pct(a['reply_rate'])} · interview {rep.pct(a['interview_rate'])}</p>"]
    for title, items in sections:
        if items:
            h.append(f"<h3 style=\"color:#1F4E79;font-size:14px;margin:16px 0 4px\">{html.escape(title)}</h3><ul style=\"margin:0;padding-left:18px\">")
            h += [f"<li>{html.escape(i)}</li>" for i in items]
            h.append("</ul>")
    h.append("<p style=\"color:#616e7c;font-size:12px\">Drafted by your career agent. Nothing was sent on your behalf.</p></div>")
    return {"subject": subject, "text": text, "html": "".join(h)}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--me", default=str(me_dir()))
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--today")
    a = ap.parse_args(argv)
    today = rep._d(a.today) or date.today()
    print(json.dumps(render(collect(Path(a.me), today, a.days), today), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
