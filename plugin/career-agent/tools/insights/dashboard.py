#!/usr/bin/env python3
"""The tracker dashboard: one self-contained HTML page of your search, light and dark.

    python tools/insights/dashboard.py [--out me/state/dashboard.html] [--json] [--today 2026-11-30]

Funnel, weekly activity, replies by source and fit band, what's due this week, interview prep trend and
sponsorship of active companies. No scripts or network requests: open it in a browser, or ask Claude to
publish it as a private artifact. --json prints the data the page is built from (for a dashboard tool).
"""
from __future__ import annotations

import argparse
import csv
import html
import json
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common.paths import me_dir  # noqa: E402
import plan as plan_mod  # noqa: E402
import report as report_mod  # noqa: E402
import tracker  # noqa: E402

FUNNEL = ["Applied", "Recruiter screen", "Interviewing", "Offer"]
REACHED = {"Applied": set(tracker.STATUS_NAMES) - {"Shortlisted", "Drafting", "Ready to apply", "Skipped"},
           "Recruiter screen": {"Recruiter screen", "Interviewing", "Offer", "Accepted"},
           "Interviewing": {"Interviewing", "Offer", "Accepted"}, "Offer": {"Offer", "Accepted"}}


def _csv(p: Path) -> list[dict]:
    return list(csv.DictReader(p.open(newline="", encoding="utf-8"))) if p.exists() else []


def data(me: Path, today: date) -> dict:
    app_csv = me / "state" / "applications.csv"
    rows = tracker.read(app_csv)
    events = tracker.read_events(app_csv)
    sent = [r for r in rows if r.get("Applied on")]
    reached_stage = {s: sum(1 for r in sent if r["Status"] in REACHED[s]) for s in FUNNEL}
    # Stages reached before a rejection still count: use the event log when there is one.
    by_key: dict[str, set] = {}
    for e in events:
        by_key.setdefault(e["key"], set()).add(e["to"])
    for s in FUNNEL[1:]:
        extra = sum(1 for r in sent if r["Status"] not in REACHED[s] and by_key.get(r["Key"], set()) & REACHED[s])
        reached_stage[s] += extra
    weeks = []
    for i in range(7, -1, -1):
        start = today - timedelta(days=today.weekday() + 7 * i)
        end = start + timedelta(days=7)
        weeks.append({"week": start.isoformat(), "applied": sum(1 for r in sent if start <= (report_mod._d(r["Applied on"]) or date.min) < end)})
    rep = report_mod.report(rows, me / "applications", today, weeks=1)
    mocks = _csv(me / "interviews" / "mocks.csv")
    mock_types = {}
    for m in mocks:
        try:
            mock_types.setdefault(m["type"], []).append(float(m["score"]))
        except (KeyError, ValueError):
            pass
    active = Counter(r["Company"] for r in rows if r["Status"] not in plan_mod.CLOSED and r["Status"] != "Skipped")
    return {"today": today.isoformat(), "total": len(rows), "sent": len(sent), "funnel": reached_stage, "weeks": weeks,
            "status": dict(Counter(r["Status"] for r in rows)), "by_source": rep.get("by_source", {}), "by_fit": rep.get("by_fit", {}),
            "mocks": {k: {"n": len(v), "avg": round(sum(v) / len(v), 2), "last": v[-1]} for k, v in mock_types.items()},
            "active_companies": active.most_common(12), "plan": plan_mod.build(me, today)}


def esc(x) -> str:
    return html.escape(str(x))


def bar(n: int, m: int) -> str:
    w = 0 if not m else max(2, round(100 * n / m))
    return f'<span class="bar"><span style="width:{w}%"></span></span>'


def page(d: dict) -> str:
    f = d["funnel"]
    top = max(f.values()) or 1
    funnel = "".join(f'<tr><th>{esc(s)}</th><td class="n">{f[s]}</td><td>{bar(f[s], top)}</td>'
                     f'<td class="n muted">{(f[s] / f["Applied"]):.0%}</td></tr>' if f["Applied"] else
                     f'<tr><th>{esc(s)}</th><td class="n">{f[s]}</td><td>{bar(0, 1)}</td><td></td></tr>' for s in FUNNEL)
    wmax = max((w["applied"] for w in d["weeks"]), default=0) or 1
    weeks = "".join(f'<div class="col" title="week of {esc(w["week"])}: {w["applied"]}"><span style="height:{max(2, round(100 * w["applied"] / wmax))}%"></span>'
                    f'<small>{esc(w["week"][5:])}</small><b>{w["applied"]}</b></div>' for w in d["weeks"])

    def rate_table(rows: dict, label: str) -> str:
        if not rows:
            return f'<p class="muted">No {label.lower()} data yet.</p>'
        body = "".join(f'<tr><th>{esc(k)}</th><td class="n">{v["sent"]}</td><td class="n">{report_mod.pct(v["reply_rate"])}</td>'
                       f'<td class="n">{report_mod.pct(v["interview_rate"])}</td><td class="muted">{"noisy" if v.get("noisy") else ""}</td></tr>' for k, v in rows.items())
        return f'<table><thead><tr><th>{esc(label)}</th><th class="n">Sent</th><th class="n">Reply</th><th class="n">Interview</th><th></th></tr></thead><tbody>{body}</tbody></table>'

    items = d["plan"]["items"][:10]
    todo = "".join(f'<li><span class="tag {esc(x["kind"])}">{esc(x["kind"])}</span> {esc(x["do"])} <span class="muted">{esc(x["hint"])}</span></li>' for x in items) or '<li class="muted">Nothing due.</li>'
    mocks = "".join(f'<tr><th>{esc(k)}</th><td class="n">{v["n"]}</td><td class="n">{v["avg"]:.1f}</td><td class="n">{v["last"]:.0f}</td></tr>' for k, v in sorted(d["mocks"].items())) \
        or '<tr><td class="muted" colspan="4">No mocks logged yet.</td></tr>'
    status = " · ".join(f"{esc(k)} {v}" for k, v in sorted(d["status"].items(), key=lambda kv: -kv[1]))
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Job search · {esc(d['today'])}</title>
<style>
:root{{color-scheme:light dark;--bg:#f7f7f5;--card:#fff;--ink:#1c1c1a;--muted:#6b6b66;--line:#e4e3de;--accent:#2f6f5e;--accent2:#c9e4da}}
@media (prefers-color-scheme:dark){{:root{{--bg:#151614;--card:#1e201d;--ink:#ecebe6;--muted:#9c9b94;--line:#2e302c;--accent:#7cc4ad;--accent2:#24453b}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}}
main{{max-width:1080px;margin:0 auto;padding:28px 20px 48px}}h1{{font-size:22px;margin:0 0 4px}}h2{{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:0 0 12px}}
.muted{{color:var(--muted)}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-top:20px}}
section{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 18px}}
.kpis{{display:flex;gap:28px;flex-wrap:wrap;margin-top:14px}}.kpis b{{display:block;font-size:26px;font-variant-numeric:tabular-nums}}
table{{width:100%;border-collapse:collapse}}th,td{{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line);font-weight:normal}}thead th{{color:var(--muted);font-size:12px}}
.n{{text-align:right;font-variant-numeric:tabular-nums}}.bar{{display:block;height:10px;background:var(--line);border-radius:5px;min-width:120px}}.bar span{{display:block;height:100%;background:var(--accent);border-radius:5px}}
.weeks{{display:flex;align-items:flex-end;gap:8px;height:150px}}.col{{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:3px}}
.col span{{width:100%;background:var(--accent);border-radius:4px 4px 0 0}}.col small{{color:var(--muted);font-size:11px}}.col b{{font-size:12px;font-variant-numeric:tabular-nums}}
ul{{list-style:none;padding:0;margin:0}}li{{padding:6px 0;border-bottom:1px solid var(--line)}}.tag{{display:inline-block;font-size:11px;padding:1px 7px;border-radius:10px;background:var(--accent2);margin-right:6px}}
</style></head><body><main>
<h1>Job search</h1><div class="muted">As of {esc(d['today'])} · {esc(status) or 'no applications yet'}</div>
<div class="kpis"><div><b>{d['sent']}</b><span class="muted">applications sent</span></div><div><b>{f['Recruiter screen']}</b><span class="muted">reached a screen</span></div>
<div><b>{f['Interviewing']}</b><span class="muted">reached interviews</span></div><div><b>{f['Offer']}</b><span class="muted">offers</span></div></div>
<div class="grid">
<section><h2>Funnel</h2><table><tbody>{funnel}</tbody></table></section>
<section><h2>Applications per week</h2><div class="weeks">{weeks}</div></section>
<section><h2>This week</h2><ul>{todo}</ul></section>
<section><h2>By source</h2>{rate_table(d['by_source'], 'Source')}</section>
<section><h2>By fit</h2>{rate_table(d['by_fit'], 'Fit')}</section>
<section><h2>Interview practice</h2><table><thead><tr><th>Round</th><th class="n">Mocks</th><th class="n">Avg</th><th class="n">Last</th></tr></thead><tbody>{mocks}</tbody></table></section>
</div></main></body></html>
"""


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--out", type=Path)
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    today = report_mod._d(a.today) or date.today()
    d = data(a.me, today)
    if a.json:
        print(json.dumps(d, indent=1, default=str))
        return 0
    out = a.out or a.me / "state" / "dashboard.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page(d), encoding="utf-8")
    print(out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
