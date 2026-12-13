#!/usr/bin/env python3
"""Demo mode: try the agent on a made-up person before running /setup with your own details.

    python tools/demo/demo.py [--dir /tmp/career-demo] [--tour]

Builds a sample `me/` folder (Alex, a senior engineer on an H-1B looking for forward deployed roles) with a
small pipeline, offers, stories and saved job-board responses, so every command works offline. With
--tour it runs the main tools against it and prints what each one shows. Then, in Claude Code:

    CAREER_AGENT_ME=/tmp/career-demo/me SCOUT_FIXTURES=tools/scout/test/fixtures/run claude
    > /plan   > /scout   > /dashboard   > /timing   > /switch

Nothing here touches your real me/ folder or the network.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
import tracker  # noqa: E402

FIXTURES = ROOT / "tools" / "scout" / "test" / "fixtures" / "run"


def build(dest: Path, today: date | None = None) -> Path:
    today = today or date.today()
    d = lambda n: (today - timedelta(days=n)).isoformat()  # noqa: E731
    me = dest / "me"
    if me.exists():
        shutil.rmtree(me)
    shutil.copytree(ROOT / "me.example", me)
    prefs = yaml.safe_load((me / "preferences.yaml").read_text()) or {}
    prefs.update({"min_sponsor_filings": 0, "travel_max_pct": 40, "avoid_quota": True})
    (me / "preferences.yaml").write_text(yaml.safe_dump(prefs, sort_keys=False))
    csvp = me / "state" / "applications.csv"
    csvp.parent.mkdir(parents=True, exist_ok=True)
    up = lambda key, on, **f: tracker.upsert(csvp, key, f, on=on)  # noqa: E731
    up("acme-ai__forward-deployed-engineer", d(30), Company="Acme AI", Role="Forward Deployed Engineer", Status="Shortlisted", Fit="84", Source="greenhouse", Country="US",
       **{"Posting URL": "https://boards.greenhouse.io/acme/jobs/4400123"})
    up("acme-ai__forward-deployed-engineer", d(27), Status="Applied")
    up("acme-ai__forward-deployed-engineer", d(17), Status="Recruiter screen", **{"Next action": "Technical screen", "Next action date": d(-3)})
    up("beta__applied-ai-engineer", d(19), Company="Beta", Role="Applied AI Engineer", Status="Applied", Fit="78", Source="referral", Country="US",
       **{"Next action": "Follow up", "Next action date": d(5)})
    up("gamma__solutions-architect", d(40), Company="Gamma", Role="Solutions Architect", Status="Applied", Fit="66", Source="ashby", Country="US")
    up("gamma__solutions-architect", d(24), Status="Rejected")
    up("delta__ai-engineer", d(2), Company="Delta", Role="AI Engineer", Status="Shortlisted", Fit="74", Source="lever", Country="US")
    up("epsilon__fde", d(35), Company="Epsilon", Role="Forward Deployed Engineer", Status="Applied", Fit="80", Source="greenhouse", Country="US")
    up("epsilon__fde", d(21), Status="Interviewing", **{"Next action": "Onsite", "Next action date": d(-4)})
    offers = yaml.safe_load((me / "offers.yaml").read_text()) or {}
    offers["current"].update({"company": "BigRetail", "notice_weeks": 2,
                              "vesting_events": [{"date": d(-20), "value": 18000}, {"date": d(-110), "value": 18000}],
                              "bonus_events": [{"date": d(-60), "value": 15000, "needs_employment_on_date": True}]})
    for o in offers.get("offers") or []:
        o.update({"deadline": d(-6), "status": "open", "start_date": d(-35), "perm": {"starts_after_months": 0, "premium_i140": "unknown"}})
    (me / "offers.yaml").write_text(yaml.safe_dump(offers, sort_keys=False))
    im = yaml.safe_load((me / "immigration.yaml").read_text()) or {}
    im["country_of_birth"] = "India"
    im["h1b"].update({"employer": "BigRetail", "first_start": "2021-10-01", "current_expiry": "2027-09-30"})
    im["green_card"].update({"employer": "BigRetail", "category": "EB2", "perm_stage": "pwd"})
    (me / "immigration.yaml").write_text(yaml.safe_dump(im, sort_keys=False))
    (me / "interviews").mkdir(exist_ok=True)
    (me / "interviews" / "mocks.csv").write_text(f"date,type,score,notes\n{d(9)},decomposition,2,scenario:roas-drop\n{d(3)},behavioral,3,\n")
    (me / "network").mkdir(exist_ok=True)
    (me / "network" / "asks.csv").write_text("id,date,company,role,key,contact,channel,warmth,source,status,nudged,outcome,updated,notes\n"
                                             f"1,{d(8)},Beta,Applied AI Engineer,beta__applied-ai-engineer,Sam Lee,email,worked-together,referrals-match,asked,,,{d(8)},\n")
    st = me / "state"
    (st / "replywatch-latest.json").write_text(json.dumps({"at": today.isoformat(), "waiting": [
        {"thread_id": "t1", "from": "Jordan (Acme AI recruiting)", "subject": "Scheduling your technical screen", "hours_waiting": 20, "priority": "high", "company": "Acme AI", "status": "Recruiter screen"}]}))
    return me


TOUR = [
    ("Weekly plan", ["tools/insights/plan.py"]),
    ("Daily phone brief", ["tools/insights/brief.py"]),
    ("Offer timing", ["tools/insights/timing.py", "window"]),
    ("Job switch planner", ["tools/visa/switch.py"]),
    ("Offer deadlines", ["tools/comp/deadlines.py", "list"]),
    ("Weekly report", ["tools/insights/report.py"]),
    ("Story bank coverage", ["tools/insights/stories.py", "coverage"]),
    ("Next practice scenario", ["tools/practice/scenarios.py", "next", "--round", "system-design"]),
]


def tour(me: Path) -> None:
    env = {**os.environ, "CAREER_AGENT_ME": str(me), "SCOUT_FIXTURES": str(FIXTURES)}
    node = shutil.which("node")
    if node and (ROOT / "tools/scout/dist/scout.mjs").exists():
        r = subprocess.run([node, "tools/scout/dist/scout.mjs", "run", "--days", "7"], cwd=ROOT, env=env, capture_output=True, text=True)
        try:
            out = json.loads(r.stdout)
            print(f"== Job finder (offline sample boards): {out.get('offered', '?')} new roles; dropped {out.get('dropped')}\n")
        except json.JSONDecodeError:
            print("== Job finder: skipped (" + (r.stderr.strip()[:120] or "no output") + ")\n")
    for title, cmd in TOUR:
        r = subprocess.run([sys.executable, *cmd], cwd=ROOT, env=env, capture_output=True, text=True)
        print(f"== {title}  ({' '.join(cmd)})\n{(r.stdout or r.stderr).strip()[:1500]}\n")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=Path, default=Path(os.environ.get("TMPDIR", "/tmp")) / "career-demo")
    ap.add_argument("--tour", action="store_true")
    a = ap.parse_args(argv)
    me = build(a.dir)
    print(f"Demo folder: {me}\nTry it in Claude Code with: CAREER_AGENT_ME={me} SCOUT_FIXTURES={FIXTURES.relative_to(ROOT)} claude\n")
    if a.tour:
        tour(me)
    return 0


if __name__ == "__main__":
    sys.exit(main())
