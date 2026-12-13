"""Tests for the third feature round: switch planner, NIW, deadlines, agency guard, delivery and pitch drills,
question bank, reply watch, calendar plan, answers library, references, brief, prospects, pulse, re-queue,
keywords, events, stability, international sponsor builder, base CVs, me/ sync, evals, retro, variants, demo."""
from __future__ import annotations

import csv
import json
import subprocess
import sys
import tarfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
for sub in ("tools", "tools/insights", "tools/tracker", "tools/visa", "tools/practice", "tools/comp", "tools/cv", "tools/sponsors", "tools/evals", "tools/demo", "tools/common"):
    sys.path.insert(0, str(ROOT / sub))

import answers_lib  # noqa: E402
import bases  # noqa: E402
import brief  # noqa: E402
import build_intl  # noqa: E402
import calendar_plan  # noqa: E402
import deadlines  # noqa: E402
import delivery  # noqa: E402
import demo  # noqa: E402
import events  # noqa: E402
import keywords  # noqa: E402
import mesync  # noqa: E402
import niw  # noqa: E402
import pitch  # noqa: E402
import plan  # noqa: E402
import prospects  # noqa: E402
import pulse  # noqa: E402
import qbank  # noqa: E402
import rank_eval  # noqa: E402
import references  # noqa: E402
import replywatch  # noqa: E402
import represent  # noqa: E402
import requeue  # noqa: E402
import stability  # noqa: E402
import switch  # noqa: E402
import tracker  # noqa: E402
import variants  # noqa: E402

TODAY = date(2026, 12, 13)


@pytest.fixture()
def me(tmp_path: Path) -> Path:
    return demo.build(tmp_path, TODAY)


# ------------------------------------------------------------------ switch planner

def test_switch_forfeits_and_risks(me):
    p = switch.build(me, TODAY)
    o = p["offers"][0]
    assert o["forfeit_if_resign_by"] == 33000
    assert any("lost when you leave" in r for r in o["risks"])
    assert any("has passed" in n for n in o["notes"])  # 2021 start: the 106(a) filing date is behind us
    assert o["recommended_resign"] > o["resign_by"]
    assert any("PERM start" in q for q in o["ask_in_writing"])


def test_switch_with_approved_i140(me):
    im = yaml.safe_load((me / "immigration.yaml").read_text())
    im["green_card"].update({"i140_approved": "2026-11-01", "priority_date": "2026-03-01"})
    (me / "immigration.yaml").write_text(yaml.safe_dump(im))
    o = switch.build(me, TODAY)["offers"][0]
    assert any("keeps its priority date 2026-03-01" in n for n in o["notes"])
    assert any("180 days" in r for r in o["risks"])  # approved less than 180 days before resigning


def test_business_days():
    assert switch.add_business_days(date(2026, 12, 11), 1) == date(2026, 12, 14)  # Friday + 1 = Monday


# ------------------------------------------------------------------ NIW

def test_niw_status_and_citations(me):
    d = niw.load(me)
    assert not niw.status(d, me)["endeavor"]
    d = {"endeavor": "Reliable evaluation methods for enterprise AI agents", "publications": [{"doi": "10.1/x"}],
         "letters": [{"id": "a", "relation": "independent", "status": "in-hand"}], "exhibits": []}
    niw.save(me, d)
    s = niw.status(niw.load(me), me)
    assert s["endeavor"] and s["letters"]["independent"] == 1
    assert any("independent recommenders" in n for n in s["next"])
    got = niw.fetch_citations(["10.1/x"], fetcher=lambda url: json.dumps({"cited_by_count": 362}))
    assert got == {"10.1/x": 362}


# ------------------------------------------------------------------ deadlines, agency guard, references

def test_deadlines_and_draft(me):
    dl = deadlines.deadlines(me, TODAY)
    assert dl and dl[0]["days_left"] == 6 and dl[0]["urgency"] == "soon"
    text = deadlines.draft("Example AI", dl[0]["deadline"], [])
    assert "extend the deadline" in text and "final stages" not in text
    assert "final stages" in deadlines.draft("Example AI", dl[0]["deadline"], [{"company": "Epsilon"}])


def test_agency_guard(me):
    r = represent.check(me, "Acme AI", "Forward Deployed Engineer", "TechStaff", TODAY)
    assert r["verdict"] == "don't"
    assert represent.check(me, "Zeta", "", "TechStaff", TODAY)["verdict"] == "ok"
    p = me / "network" / "represent.csv"
    p.write_text("date,agency,recruiter,company,role,expires,notes\n2026-12-01,OtherAgency,,Zeta,,2027-03-01,\n")
    assert represent.check(me, "Zeta Inc", "ML Engineer", "TechStaff", TODAY)["verdict"] == "don't"


def test_references_due(me):
    assert any(x["ref"] is None for x in references.due(me, TODAY))  # late-stage processes, no references yet
    references.save(me, {"references": [{"id": "pat", "name": "Pat", "consented": "2026-12-01", "best_for": ["delivery"], "briefs": []}]})
    due = references.due(me, TODAY)
    assert any(x["ref"] == "pat" and x["company"] == "Epsilon" for x in due)


# ------------------------------------------------------------------ delivery, pitch, question bank

TRANSCRIPT = """[00:00] Interviewer: Tell me about a project.
[00:05] Me: Um so basically we made a tool, you know, and um we kind of put it out there and we we we iterated a lot, I think,
and maybe it went well, sort of, and then we looked at the numbers at the end and the result was 500 weekly users.
[01:30] Interviewer: Thanks.
"""


def test_delivery_feedback():
    turns = delivery.parse(TRANSCRIPT, "Me")
    r = delivery.analyse(turns)
    assert r["fillers_per_100"] > 3 and r["answers"][0]["first_result_at"] > 0.7
    assert any("Filler" in f for f in r["fixes"]) and any("late" in f for f in r["fixes"])
    assert any("\"we\"" in f for f in r["fixes"])


def test_pitch_checks(me):
    facts = "500 weekly users 8 weeks"
    assert pitch.check("I'm Alex. " + "word " * 70 + "with 500 users.", "30s", facts) == []
    issues = pitch.check("I'm Alex and I grew revenue 37% " + "word " * 300, "2min", facts)
    assert any("37" in i for i in issues) and any("forward-looking" in i for i in issues)


def test_question_bank(tmp_path):
    for co, q, went in (("A", "Design a RAG system for internal documents", "badly"), ("B", "Design a RAG system over company documents", "ok"),
                        ("C", "Tell me about a conflict with your manager", "well")):
        qbank.add(tmp_path, {"company": co, "round": "system-design" if "RAG" in q else "behavioral", "question": q, "went": went})
    rows = qbank.load(tmp_path)
    rep = qbank.repeats(rows)
    assert len(rep) == 1 and rep[0]["companies"] == ["A", "B"]
    assert qbank.drill(rows)[0]["question"].startswith("Design a RAG")


# ------------------------------------------------------------------ replies, brief, calendar, answers library

def test_replywatch(me):
    now = datetime(2026, 12, 13, 12, tzinfo=timezone.utc)
    threads = [
        {"thread_id": "1", "from_email": "jordan@acme-ai.com", "from_name": "Jordan", "subject": "Scheduling your interview", "last_inbound": "2026-12-12T09:00:00Z", "last_outbound": None},
        {"thread_id": "2", "from_email": "jobalerts-noreply@linkedin.com", "subject": "New jobs", "last_inbound": "2026-12-12T09:00:00Z"},
        {"thread_id": "3", "from_email": "friend@gmail.com", "subject": "Dinner?", "last_inbound": "2026-12-12T09:00:00Z"},
        {"thread_id": "4", "from_email": "r@beta.com", "subject": "Next steps for the role", "last_inbound": "2026-12-12T09:00:00Z", "last_outbound": "2026-12-12T10:00:00Z"},
    ]
    w = replywatch.classify(threads, me, now, 12)
    assert [x["thread_id"] for x in w] == ["1"] and w[0]["hours_waiting"] == 27
    assert len(replywatch.new_alerts(w, me, now, 12)) == 1
    assert replywatch.new_alerts(w, me, now + timedelta(hours=1), 12) == []  # not again within 12 hours


def test_brief(me):
    b = brief.build(me, TODAY)
    assert "Reply to 1" in b["push"] and len(b["push"]) <= 300
    assert b["counts"]["overdue"] >= 1


def test_calendar_plan(me):
    ev = calendar_plan.plan(me, "epsilon__fde", "onsite", datetime(2026, 12, 17, 14, 0), 90)
    kinds = [e["kind"] for e in ev]
    assert kinds == ["interview", "prep", "follow-up"]
    assert ev[1]["start"].startswith("2026-12-16T19:00") and ev[0]["timeZone"] == "America/New_York"
    assert "Epsilon" in ev[0]["summary"]


def test_answers_library(tmp_path):
    assert answers_lib.sensitive("Will you now or in the future require visa sponsorship?")
    assert answers_lib.sensitive("What are your salary expectations?")
    assert not answers_lib.sensitive("Why do you want to work here?")
    d = {"answers": [{"id": "why", "question": "Why do you want to work at our company?", "tags": ["motivation"], "text": "…"}]}
    assert answers_lib.find(d, "Why do you want to join this company?")[0]["id"] == "why"


# ------------------------------------------------------------------ prospects, pulse, re-queue, keywords, events

def test_prospects(me):
    (me / "state" / "signals-latest.json").write_text(json.dumps({"signals": [
        {"company": "Nova AI", "title": "Nova AI raises Series C", "link": "https://x.example/a", "date": "2026-12-01T00:00:00Z", "categories": ["funding"]},
        {"company": "Acme AI", "title": "Acme opens NYC office", "link": "https://x.example/b", "date": "2026-12-02T00:00:00Z", "categories": ["new-office"]},
        {"company": "Gone Co", "title": "Gone Co lays off 30%", "link": "https://x.example/c", "date": "2026-12-03T00:00:00Z", "categories": ["caution"]}]}))
    r = prospects.rank(me, 60, TODAY)
    names = [x["company"] for x in r]
    assert names == ["Nova AI"]  # Acme already has an application; Gone Co only has a caution signal


def test_pulse_and_requeue(me, tmp_path):
    st = me / "state"
    (st / "candidates-2026-12-01.json").write_text(json.dumps({"candidates": [
        {"key": "a__fde", "company": "A", "title": "Forward Deployed Engineer", "postedAt": "2026-12-01", "pay": {"min": 180000, "max": 240000}},
        {"key": "b__swe", "company": "B", "title": "Software Engineer", "postedAt": "2026-11-20"}]}))
    (st / "seen.json").write_text(json.dumps({"a__fde": {"status": "ranked", "score": 64, "first": "2026-12-01", "title": "Forward Deployed Engineer", "company": "A"},
                                              "b__swe": {"status": "applied", "first": "2026-11-20", "title": "Software Engineer", "company": "B"}}))
    p = pulse.pulse(pulse.load(me), 8, None, TODAY)
    assert p["roles"] == 2 and any("forward-deployed" in v for v in p["by_week"].values())
    r = requeue.requeue(me, 30, 70, TODAY)
    data = json.loads(Path(r["wrote"]).read_text())
    assert [c["key"] for c in data["candidates"]] == ["a__fde"]


def test_keywords_check(me):
    t = {"postings": 3, "skills": [("python", 3), ("rag", 3), ("kubernetes", 2)], "titles": []}
    (me / "cv.yaml").write_text("skills: [Python, RAG]\n")
    r = keywords.check("I build things in Python.", me, t)
    assert r["covered"] == ["python"]
    assert ("rag", 3) in r["add (on your CV, missing from the profile)"]
    assert ("kubernetes", 2) in r["in demand, not on your CV (only add if true)"]


def test_events(me):
    (me / "watchlist.yaml").write_text(yaml.safe_dump({"companies": [{"name": "Databricks"}]}))
    events.save(me, [
        {"id": "e1", "date": "2026-12-17", "title": "Agents meetup hosted by Databricks", "host": "Databricks", "url": "https://e.example/1", "companies": "", "status": ""},
        {"id": "e2", "date": "2026-12-15", "title": "Knitting club", "host": "", "url": "https://e.example/2", "companies": "", "status": ""},
        {"id": "e3", "date": "2026-11-01", "title": "Old AI event", "host": "", "url": "https://e.example/3", "companies": "", "status": ""}])
    up = events.upcoming(me, 30, TODAY)
    assert [e["id"] for e in up] == ["e1", "e2"] and up[0]["targets"] == ["databricks"]


# ------------------------------------------------------------------ stability, international sponsors

def test_stability(me):
    hi = stability.score(me, "Databricks", TODAY)
    assert hi["band"] == "steady"
    stability.add_layoff(me, "Databricks", "2026-10-01", "https://news.example/layoff", 100)
    lo = stability.score(me, "Databricks", TODAY)
    assert lo["score"] < hi["score"] and lo["layoffs"] and lo["ask"]
    with pytest.raises(SystemExit):
        stability.add_layoff(me, "X", "2026-10-01", "not-a-link")


def test_build_intl(tmp_path):
    uk = tmp_path / "uk.csv"
    uk.write_text('"Organisation Name","Town/City","County","Type & Rating","Route"\n"Acme Ltd","London","","Worker (A rating)","Skilled Worker"\n'
                  '"Farm Co","Kent","","Temporary Worker","Seasonal Worker"\n')
    ca = tmp_path / "ca.csv"
    ca.write_text("Positive LMIA employers\n\nProvince/Territory,Program Stream,Employer,Address,Occupation,Incorporate Status,Approved LMIAs,Approved Positions\n"
                  "Ontario,High Wage,Maple Soft Inc,Toronto,21231-Software engineers and designers,Yes,2,3\n"
                  "Ontario,High Wage,Maple Soft Inc,Toronto,21232-Software developers and programmers,Yes,1,2\n"
                  "Ontario,Low Wage,Bakery,Toronto,65201-Food counter attendants,Yes,1,5\n")
    assert build_intl.uk(uk, ["Skilled Worker"]) == {"ACME": ("Acme Ltd", 1)}
    assert build_intl.ca(ca, "212") == {"MAPLE SOFT": ("Maple Soft Inc", 5)}
    out = tmp_path / "sponsors.csv"
    out.write_text("country,employer_norm,employer_name,filings\nUS,X,X Inc,5\nGB,OLD,Old Ltd,1\n")
    assert build_intl.merge(out, "GB", build_intl.uk(uk, ["Skilled Worker"])) == 1
    rows = list(csv.DictReader(out.open()))
    assert {(r["country"], r["employer_norm"]) for r in rows} == {("US", "X"), ("GB", "ACME")}


# ------------------------------------------------------------------ base CVs

def test_bases(me):
    cv = {"basics": {"name": "Alex", "headline": "Engineer"}, "summary": "s", "experience": [
        {"company": "BigRetail", "bullets": ["Built data pipelines", "Shipped an LLM deck generator to 500 users", "Mentored 3 engineers"]}],
        "skills": [{"group": "Databases", "items": ["SQL"]}, {"group": "AI/ML", "items": ["RAG"]}]}
    r = {"family": "forward-deployed", "headline": "Forward deployed engineer · applied AI", "lead": ["LLM"], "skills_order": ["AI/ML"], "max_bullets": 2, "approved": None}
    b = bases.build(cv, r)
    assert b["experience"][0]["bullets"] == ["Shipped an LLM deck generator to 500 users", "Built data pipelines"]
    assert b["skills"][0]["group"] == "AI/ML" and b["basics"]["headline"].startswith("Forward")
    assert any("not approved" in i for i in bases.check(cv, r))
    assert any("'40%'" in i for i in bases.check(cv, {**r, "summary": "Cut costs 40%", "approved": "2026-12-01"}))
    (me / "cv-bases").mkdir()
    (me / "cv-bases" / "forward-deployed.yaml").write_text(yaml.safe_dump({**r, "approved": "2026-12-01"}))
    (me / "cv-bases" / "solutions.yaml").write_text(yaml.safe_dump({"family": "solutions", "lead": ["customer"], "approved": "2026-12-01"}))
    assert bases.pick(me, "…", "Forward Deployed Engineer, AI")["family"] == "forward-deployed"
    assert bases.pick(me, "work with customer teams", "Account Manager")["family"] == "solutions"


# ------------------------------------------------------------------ me/ sync

def test_mesync_pack_and_guard(tmp_path):
    me = tmp_path / "me"
    (me / "state").mkdir(parents=True)
    (me / "cv.yaml").write_text("x: 1\n")
    (me / ".git").mkdir()
    (me / ".git" / "config").write_text("secret-ish")
    out = mesync.pack(me, tmp_path / "b.tar.gz")
    names = tarfile.open(out).getnames()
    assert "me/cv.yaml" in names and not any(".git" in n for n in names)
    with pytest.raises(SystemExit):
        mesync.check_remote("https://github.com/someone/mycareeragent.git")
    mesync.check_remote("https://github.com/someone/mycareeragent-me.git")
    dest = tmp_path / "restore" / "me"
    assert mesync.unpack(out, dest) == 1 and (dest / "cv.yaml").read_text() == "x: 1\n"


def test_mesync_init_and_save(tmp_path):
    remote = tmp_path / "remote.git"
    subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(remote)], check=True)
    me = tmp_path / "me"
    me.mkdir()
    (me / "cv.yaml").write_text("x: 1\n")
    env_ok = subprocess.run(["git", "config", "--global", "user.email"], capture_output=True).returncode == 0
    if not env_ok:
        subprocess.run(["git", "-C", str(tmp_path), "config", "--global", "user.email", "test@example.com"])
        subprocess.run(["git", "-C", str(tmp_path), "config", "--global", "user.name", "test"])
    mesync.init(me, str(remote))
    (me / "cv.yaml").write_text("x: 2\n")
    assert mesync.save(me, "update") == "saved"
    assert mesync.save(me, "again") == "nothing to save"
    log = subprocess.run(["git", "--git-dir", str(remote), "log", "--oneline"], capture_output=True, text=True).stdout
    assert "update" in log


# ------------------------------------------------------------------ evals, retro, variants

def test_rank_eval():
    exp = yaml.safe_load((ROOT / "evals" / "rank" / "expected.yaml").read_text())
    good = {c["id"]: sum(c["band"]) / 2 for c in exp}
    assert rank_eval.compare(good, exp)["rate"] == 1.0
    bad = {**good, "fde-good": 40}
    r = rank_eval.compare(bad, exp)
    assert r["rate"] < 1 and next(x for x in r["rows"] if x["id"] == "fde-good")["off_by"] == -38
    for c in exp:
        assert (ROOT / "evals" / "rank" / "postings" / f"{c['id']}.md").exists()


def test_retro(me):
    p = plan.build(me, TODAY - timedelta(days=7))
    plan.snapshot(me, p)
    tracker.upsert(me / "state" / "applications.csv", "delta__ai-engineer", {"Status": "Applied"}, on=(TODAY - timedelta(days=3)).isoformat())
    r = plan.retro(me, TODAY)
    assert r["done"]["applications"] == 1
    assert "applications" in r["suggest_goals"] and r["suggest_goals"]["applications"] < 8
    assert not any(s.startswith("Apply: Delta") for s in r["slipped"])


def test_variants_early_read(me):
    csvp = me / "state" / "applications.csv"
    for i in range(12):
        key = f"co{i}__role"
        tracker.upsert(csvp, key, {"Company": f"Co{i}", "Role": "FDE", "Status": "Applied"}, on="2026-11-01")
        if i < 6 and i % 6 != 5:
            tracker.upsert(csvp, key, {"Status": "Recruiter screen"}, on="2026-11-10")
        variants.record(me, key, {"letter": "yes" if i < 6 else "no"})
    r = variants.compare(me, minimum=20)
    v = r["tags"]["letter"]["_verdict"]
    assert v.startswith("early read: leaning 'yes'") and r["tags"]["letter"]["_p_best"] >= 0.8


def test_demo_tour_runs(tmp_path, capsys):
    me = demo.build(tmp_path, TODAY)
    demo.tour(me)
    out = capsys.readouterr().out
    assert "== Weekly plan" in out and "== Job switch planner" in out and "Traceback" not in out
