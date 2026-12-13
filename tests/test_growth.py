"""Tests for the growth features: timing, triage, asks, stories, scenarios, loops, packet, plan, variants,
rejections, footprint, dashboard, proof scaffold, and an end-to-end mock run against offline fixtures."""
from __future__ import annotations

import csv
import json
import os
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
for sub in ("tools", "tools/insights", "tools/tracker", "tools/visa", "tools/practice", "tools/proof"):
    sys.path.insert(0, str(ROOT / sub))

import asks  # noqa: E402
import dashboard  # noqa: E402
import footprint  # noqa: E402
import loops  # noqa: E402
import packet  # noqa: E402
import plan  # noqa: E402
import rejections  # noqa: E402
import scenarios  # noqa: E402
import stories  # noqa: E402
import timing  # noqa: E402
import tracker  # noqa: E402
import triage  # noqa: E402
import variants  # noqa: E402

PY = sys.executable
TODAY = date(2026, 11, 29)


@pytest.fixture()
def me(tmp_path: Path) -> Path:
    """A synthetic user: the example templates plus a small pipeline with dated status changes."""
    m = tmp_path / "me"
    shutil.copytree(ROOT / "me.example", m)
    csvp = m / "state" / "applications.csv"
    csvp.parent.mkdir(parents=True, exist_ok=True)
    tracker.upsert(csvp, "acme__ml", {"Company": "Acme", "Role": "ML Engineer", "Status": "Shortlisted", "Fit": "78", "Source": "greenhouse", "Country": "US"}, on="2026-10-30")
    tracker.upsert(csvp, "acme__ml", {"Status": "Applied"}, on="2026-11-02")
    tracker.upsert(csvp, "acme__ml", {"Status": "Recruiter screen", "Next action": "Screen", "Next action date": "2026-12-02"}, on="2026-11-12")
    tracker.upsert(csvp, "beta__fde", {"Company": "Beta", "Role": "FDE", "Status": "Applied", "Fit": "82", "Source": "referral", "Country": "US",
                                       "Next action": "Follow up", "Next action date": "2026-11-24"}, on="2026-11-10")
    tracker.upsert(csvp, "gamma__swe", {"Company": "Gamma", "Role": "Senior SWE", "Status": "Applied", "Fit": "64", "Source": "ashby", "Country": "US"}, on="2026-10-20")
    tracker.upsert(csvp, "gamma__swe", {"Status": "Rejected"}, on="2026-11-05")
    tracker.upsert(csvp, "delta__ai", {"Company": "Delta", "Role": "Applied AI Engineer", "Status": "Shortlisted", "Fit": "74", "Source": "lever", "Country": "US"})
    tracker.upsert(csvp, "eps__sa", {"Company": "Epsilon", "Role": "Solutions Architect", "Status": "Applied", "Fit": "70", "Source": "greenhouse", "Country": "US"}, on="2026-11-01")
    tracker.upsert(csvp, "eps__sa", {"Status": "Interviewing", "Next action": "Onsite", "Next action date": "2026-12-03"}, on="2026-11-15")
    return m


def rows(me: Path):
    p = me / "state" / "applications.csv"
    return tracker.read(p), tracker.read_events(p)


# ------------------------------------------------------------------ tracker events

def test_events_and_last_contact(me):
    r, ev = rows(me)
    acme = next(x for x in r if x["Key"] == "acme__ml")
    assert acme["Applied on"] == "2026-11-02" and acme["Last contact"] == "2026-11-12"
    assert [e["to"] for e in ev if e["key"] == "acme__ml"] == ["Shortlisted", "Applied", "Recruiter screen"]


# ------------------------------------------------------------------ timing

def test_timing_scheduled_step_is_not_stalled(me):
    r, ev = rows(me)
    est = {e["key"]: e for e in timing.estimate(r, ev, timing.learn(ev), TODAY)}
    assert not est["acme__ml"]["overdue"] and est["acme__ml"]["scheduled"] == "2026-12-02"
    assert est["beta__fde"]["overdue"]  # applied 19 days ago, nothing since
    p = timing.plan(r, ev, TODAY, target="eps__sa")
    acts = {a["key"]: a["action"] for a in p["actions"]}
    assert acts["beta__fde"] == "chase" and acts["delta__ai"].startswith("apply")


def test_timing_learns_from_enough_samples():
    ev = []
    for i, k in enumerate("abc"):
        ev += [{"date": f"2026-10-0{i + 1}", "key": k, "to": "Applied"}, {"date": f"2026-10-{i + 11}", "key": k, "to": "Recruiter screen"}]
    learned = timing.learn(ev)
    assert learned["days"]["to_screen"] == 10 and learned["basis"]["to_screen"] == "yours"


# ------------------------------------------------------------------ triage

PREFS = {"needs_sponsorship": True, "roles": ["Applied AI Engineer"], "pay": {"base_min": 200000}, "remote": "preferred"}


def test_triage_scam_free_mail_big_employer():
    t = triage.triage("From: HR <amazon.jobs.team@gmail.com>\n\nInterview on Telegram. We will mail you a cheque; send a $50 fee for equipment.", PREFS)
    assert t["verdict"] == "likely scam"
    assert any("free-mail" in f for f in t["scam_flags"]) and any("cheque" in f for f in t["scam_flags"])
    assert t["sponsor_record"] is None


def test_triage_no_sponsorship_and_contract():
    t = triage.triage("From: Raj <raj@staffing.example>\n\nC2C Java contract, $65/hr, onsite Dallas. US citizens or GC holders only, no sponsorship.", PREFS)
    assert t["verdict"] == "polite no" and t["visa"] == "says no sponsorship"


def test_triage_below_floor():
    t = triage.triage("From: a@corp.example\n\nApplied AI Engineer, base $150k-$170k, remote.", PREFS)
    assert t["verdict"] == "polite no" and "below" in t["pay"]


# ------------------------------------------------------------------ asks

def test_asks_nudge_once_then_let_go(tmp_path):
    f = tmp_path / "asks.csv"
    rows_ = asks.load(f)
    asks.add(rows_, date(2026, 11, 1), company="Beta", contact="Sam", warmth="close", channel="email", source="manual")
    asks.save(f, rows_)
    due = asks.due(asks.load(f), date(2026, 11, 7))
    assert due and "nudge" in due[0]["action"]
    rows_ = asks.load(f)
    rows_[0]["nudged"] = "2026-11-07"
    assert "let it go" in asks.due(rows_, date(2026, 11, 13))[0]["action"]
    assert asks.stats(rows_)["by_warmth"]["close"]["asked"] == 1


# ------------------------------------------------------------------ stories, scenarios, loops

def test_story_bank_coverage_and_checks(me):
    bank = stories.load_bank(me)
    st = yaml.safe_load((me / "stories.yaml").read_text())["stories"]
    cov = stories.coverage(st, bank)
    assert cov["gaps"]  # one template story can't cover every competency
    issues = stories.check([{**st[0], "result": "Saved 97% of costs"}], "")
    assert any("97" in i for i in issues)


def test_scenarios_and_questions_validate():
    items = scenarios.load(ROOT / "nonexistent-me")
    assert len(items) >= 6 and not [e for s in items for e in scenarios.validate(s)]
    q = yaml.safe_load((ROOT / "data" / "questions" / "behavioral.yaml").read_text())
    comps = set(q["competencies"])
    assert all(set(x["tags"]) <= comps for x in q["questions"])


def test_loop_validation():
    good = {"company": "X", "role_family": "fde", "as_of": "2026-10-01", "confidence": "reported", "sources": [{"title": "guide", "url": "https://example.com/a", "kind": "official"}],
            "stages": [{"name": "Screen", "format": "call", "grades": ["motivation"], "prep": "pitch"}]}
    assert loops.validate(good) == []
    assert loops.validate({**good, "sources": [{"url": "http://x"}]})  # must be https
    for p in (ROOT / "data" / "loops").glob("*.yaml"):
        assert loops.validate(yaml.safe_load(p.read_text())) == [], p


# ------------------------------------------------------------------ packet, plan, variants, rejections, footprint, dashboard

def test_packet_uses_tracker_name_and_lists_gaps(me):
    d = me / "applications" / "eps__sa"
    d.mkdir(parents=True)
    (d / "posting.md").write_text("# Solutions Architect — Epsilon\n\n## Requirements\n- Python\n- LLM apps\n")
    text, missing = packet.build("eps__sa", "onsite", None, None, me)
    assert text.startswith("# Epsilon") and any("/research Epsilon" in m for m in missing)


def test_weekly_plan(me):
    p = plan.build(me, TODAY)
    dos = [x["do"] for x in p["items"]]
    assert dos[0].startswith("Beta")  # overdue follow-up first
    assert not any(d.startswith("Chase: Beta") for d in dos)  # not listed twice
    assert any(d.startswith("Apply: Delta") for d in dos)
    assert p["goals"]["applications"] == 8


def test_variants_refuse_small_samples(me):
    variants.record(me, "beta__fde", variants.parse_tags("letter:yes,lead:genai"))
    variants.record(me, "acme__ml", variants.parse_tags("letter:no,lead:platform"))
    r = variants.compare(me, minimum=20)
    assert r["applications"] == 2 and r["tags"]["letter"]["_verdict"] == "not enough data yet"
    lo, hi = variants.wilson(1, 1)
    assert lo < 0.5 and hi == 1.0


def test_rejections_calibration(me):
    rejections.log(me, "gamma__swe", "application", reason="not moving forward")
    r = rejections.review(me)
    assert r["by_stage"] == {"application": 1} and r["calibration"]["60-74"]["rejected"] == 1
    assert (me / "state" / "calibration.json").exists()


def test_footprint_check():
    issues = footprint.check("Our internal roadmap: revenue up 12% (see https://jira.corp.example.com/X).", "500 users", ["Falcon"])
    text = " ".join(issues)
    assert "internal" in text and "revenue" in text and "jira" in text and "12%" in text
    assert footprint.check("Shipped to 500 users.", "500 users", []) == []


def test_dashboard_page(me):
    d = dashboard.data(me, TODAY)
    assert d["funnel"] == {"Applied": 4, "Recruiter screen": 2, "Interviewing": 1, "Offer": 0}
    html = dashboard.page(d)
    assert html.startswith("<!DOCTYPE html>") and "<script" not in html and "prefers-color-scheme:dark" in html


# ------------------------------------------------------------------ proof scaffold

def test_proof_scaffold_self_check(tmp_path):
    r = subprocess.run([PY, str(ROOT / "tools/proof/new.py"), "rmc", "--out", str(tmp_path / "rmc"), "--title", "Retail media copilot",
                        "--one-liner", "Ask your ad data questions.", "--check"], capture_output=True, text=True, timeout=300)
    assert r.returncode == 0, r.stderr
    assert "30/30" in r.stdout
    assert (tmp_path / "rmc" / "LICENSE").read_text().startswith("MIT License")
    assert not list((tmp_path / "rmc").rglob("*.tmpl"))


# ------------------------------------------------------------------ end to end, offline

@pytest.mark.skipif(not shutil.which("node") or not (ROOT / "tools/scout/dist/scout.mjs").exists(), reason="needs node and the scout bundle")
def test_mock_run_end_to_end(me, tmp_path):
    env = {**os.environ, "CAREER_AGENT_ME": str(me)}
    scout = ["node", str(ROOT / "tools/scout/dist/scout.mjs")]
    fx = str(ROOT / "tools/scout/test/fixtures/run")

    def run(*args):
        r = subprocess.run([*args], capture_output=True, text=True, env=env, timeout=180, cwd=ROOT)
        assert r.returncode == 0, r.stderr + r.stdout
        return r.stdout

    out = json.loads(run(*scout, "run", "--fixtures", fx, "--days", "7"))
    cands = json.loads(Path(out["wrote"]).read_text())["candidates"]
    titles = {c["title"] for c in cands}
    assert "Forward Deployed Engineer, AI" in titles  # Databricks, sponsors, US
    assert "Senior Software Engineer, Platform" not in titles  # "without sponsorship" fails the gate
    assert out["dropped"]["gate"] == 1 and out["dropped"]["title"] == 1 and out["dropped"]["country"] == 1
    # A second run the same day keeps what /rank hasn't scored yet.
    out2 = json.loads(run(*scout, "run", "--fixtures", fx, "--days", "7"))
    assert {c["title"] for c in json.loads(Path(out2["wrote"]).read_text())["candidates"]} == titles

    alerts = tmp_path / "alerts"
    alerts.mkdir()
    (alerts / "li.html").write_text('From: LinkedIn <jobalerts-noreply@linkedin.com>\n\n<a href="https://www.linkedin.com/comm/jobs/view/1/">Forward Deployed Engineer</a>'
                                    '<div>Acme AI · New York, NY</div>')
    prefs = yaml.safe_load((me / "preferences.yaml").read_text())
    prefs["min_sponsor_filings"] = 0
    (me / "preferences.yaml").write_text(yaml.safe_dump(prefs))
    a = json.loads(run(*scout, "alerts", str(alerts), "--fixtures", fx))
    # The scout run already offered Acme AI's role (unknown sponsors are kept, flagged), so the alert is a repeat.
    assert a["jobs"] == 1 and a["dropped"]["seen"] == 1
    acme = next(c for c in cands if c["company"] == "Acme AI")
    assert acme["sponsorMatched"] is False and any("no sponsor record" in w for w in acme["why"])
    sneaky = [c for c in cands if c["company"] == "Sneaky Inc"]
    assert all(c.get("integrity") for c in sneaky)

    for cmd in (["tools/insights/plan.py", "--today", "2026-11-29"], ["tools/insights/timing.py", "--today", "2026-11-29", "plan"],
                ["tools/insights/report.py"], ["tools/insights/dashboard.py", "--today", "2026-11-29"], ["tools/insights/rejections.py", "review"],
                ["tools/insights/stories.py", "coverage"], ["tools/practice/scenarios.py", "next", "--round", "decomposition"]):
        run(PY, *cmd)
    assert (me / "state" / "dashboard.html").exists()
