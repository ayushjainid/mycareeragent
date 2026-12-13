"""Tests for the visa, comp, insights, practice, registry, portfolio, ATS, data and plugin tools."""
from __future__ import annotations

import csv
import json
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
for sub in ("tools", "tools/visa", "tools/comp", "tools/insights", "tools/sponsors", "tools/registry", "tools/portfolio", "tools/plugin", "tools/tracker"):
    sys.path.insert(0, str(ROOT / sub))

import build_site  # noqa: E402
import build_us  # noqa: E402
import digest  # noqa: E402
import latest_dol_urls  # noqa: E402
import mocks  # noqa: E402
import offers  # noqa: E402
import report  # noqa: E402
import tracker  # noqa: E402
import validate  # noqa: E402
import visa  # noqa: E402

PY = sys.executable


# ------------------------------------------------------------------ visa

def test_timeline_with_vested_i140():
    t = visa.timeline({"h1b": {"first_start": "2023-10-01"},
                       "green_card": {"perm_filed": "2025-03-01", "i140_approved": "2026-02-01"}}, date(2026, 11, 28))
    assert t["six_year_date"] == "2029-10-01"
    assert t["extensions"] == {"one_year_ac21_106a": True, "three_year_ac21_104c": True}
    assert t["i140_withdrawal_proof"] is True
    assert t["switch_risk"] == "low"
    assert any("priority date carries over" in s for s in t["if_you_switch"])


def test_timeline_flags_risk_and_unvested_i140():
    late = visa.timeline({"h1b": {"first_start": "2021-06-01"}}, date(2026, 11, 28))
    assert late["switch_risk"] == "high" and any("already passed" in s for s in late["if_you_switch"])
    fresh = visa.timeline({"h1b": {"first_start": "2024-10-01"}, "green_card": {"i140_approved": "2026-10-01"}}, date(2026, 11, 28))
    assert fresh["i140_withdrawal_proof"] is False and fresh["switch_risk"] == "medium"
    assert any("2027-03-30" in n for n in fresh["notes"])
    assert visa.timeline({}, date(2026, 11, 28))["assumptions"]


def test_employer_matching_ignores_spaces():
    rows = [{"employer_norm": "WAL MART ASSOCIATES", "filings": "5"}, {"employer_norm": "GOOGLE CLOUD", "filings": "2"}, {"employer_norm": "GOOGLE", "filings": "9"}]
    assert [r["filings"] for r in visa._match(rows, "Walmart Inc.")] == ["5"]
    assert [r["filings"] for r in visa._match(rows, "Google")] == ["9"]
    assert visa._match(rows, "Goo") == []


# ------------------------------------------------------------------ DOL data

def test_build_us_from_sample(tmp_path):
    (tmp_path / "lca.csv").write_text(
        "CASE_STATUS,DECISION_DATE,VISA_CLASS,EMPLOYER_NAME,SOC_CODE,PW_WAGE_LEVEL,JOB_TITLE,WAGE_RATE_OF_PAY_FROM,WAGE_UNIT_OF_PAY\n"
        "Certified,2026-01-10,H-1B,\"Acme, Inc.\",15-1252.00,Level III,Senior Software Engineer,\"$200,000\",Year\n"
        "Certified,2026-01-11,H-1B,ACME INC,15-1252.00,Level II,Software Engineer,190000,Year\n"
        "Certified,2026-01-12,H-1B,Acme Inc,15-1252.00,Level II,Software Engineer,100,Hour\n"
        "Certified,2026-01-12,E-3 Australian,Acme Inc,15-1252.00,,Software Engineer,1,Year\n")
    (tmp_path / "perm.csv").write_text("CASE_STATUS,DECISION_DATE,RECEIVED_DATE,EMP_BUSINESS_NAME,PWD_SOC_CODE\n"
                                       "Certified,2026-05-01,2025-09-01,Acme Inc,15-1252\nDenied,2026-06-01,2025-10-01,Acme Inc,15-1252\n")
    (tmp_path / "sponsors.csv").write_text("country,employer_norm,employer_name,filings\nGB,ACME,Acme Ltd,1\nUS,OLD,Old,9\n")
    # The same file twice stands in for overlapping quarterly releases: cases must not double.
    (tmp_path / "lca.csv").write_text("CASE_NUMBER," + (tmp_path / "lca.csv").read_text().replace("\nCertified", "\nX,Certified").replace("X,", "I-1,", 1)
                                      .replace("X,", "I-2,", 1).replace("X,", "I-3,", 1).replace("X,", "I-4,", 1))
    assert build_us.main(["--lca", str(tmp_path / "lca.csv"), "--lca", str(tmp_path / "lca.csv"), "--perm", str(tmp_path / "perm.csv"), "--out", str(tmp_path)]) == 0
    lca = list(csv.DictReader((tmp_path / "us_lca.csv").open()))
    assert lca[0]["employer_norm"] == "ACME" and lca[0]["filings"] == "3"
    perm = list(csv.DictReader((tmp_path / "us_perm.csv").open()))
    assert perm[0]["certified"] == "1" and perm[0]["denied"] == "1" and perm[0]["median_days"] == "242"
    wages = list(csv.DictReader((tmp_path / "us_wages.csv").open()))
    assert wages[0]["title_family"] == "software engineer" and wages[0]["p50"] == "200000"
    sp = (tmp_path / "sponsors.csv").read_text()
    assert "US,ACME," in sp and ",3\n" in sp and "GB,ACME" in sp and "US,OLD" not in sp


def test_latest_dol_urls_picks_newest_release():
    html = ('<a href="/f/LCA_Disclosure_Data_FY2026_Q1.xlsx">a</a><a href="/f/LCA_Disclosure_Data_FY2025_Q4.xlsx">b</a>'
            '<a href="/f/PERM_Disclosure_Data_New_Form_FY2026_Q1.xlsx">c</a><a href="/f/PERM_Disclosure_Data_FY2026_Q1.xlsx">d</a>'
            '<a href="/f/PERM_Disclosure_Data_FY2025.xlsx">e</a>')
    u = latest_dol_urls.latest(html)
    assert u["LCA"] == ["https://www.dol.gov/f/LCA_Disclosure_Data_FY2026_Q1.xlsx"]
    assert len(u["PERM"]) == 2 and all("FY2026_Q1" in x for x in u["PERM"])
    q = latest_dol_urls.latest(html + '<a href="/f/LCA_Disclosure_Data_FY2026_Q2.xlsx">q2</a>')
    assert [x.rsplit("_", 1)[-1] for x in q["LCA"]] == ["Q1.xlsx", "Q2.xlsx"]


# ------------------------------------------------------------------ offers

def test_offer_value_and_compare():
    v = offers.value({"company": "X", "base": 200000, "annual_raise_pct": 0, "bonus_target_pct": 10, "sign_on": 20000,
                      "equity": {"type": "rsu", "grant_value": 400000, "schedule": [40, 30, 20, 10]}})
    assert v["years"] == [200000 + 20000 + 20000 + 160000, 340000, 300000, 260000]
    o = offers.value({"base": 100000, "annual_raise_pct": 0, "equity": {"type": "options", "shares": 1000, "strike": 2, "preferred_price": 12,
                                                                     "private": True, "liquidity_discount_pct": 50}})
    assert o["years"][0] == 100000 + 1250
    doc = yaml.safe_load((ROOT / "me.example" / "offers.yaml").read_text())
    assert offers.compare(doc)["offers"] == []  # the template's sample offer is ignored
    for x in doc["offers"]:
        x["status"] = "open"
    res = offers.compare(doc)
    assert res["offers"][0]["vs_current_year1"] is not None and "4-yr avg" in offers.table(res)


# ------------------------------------------------------------------ insights

@pytest.fixture
def pipeline(tmp_path):
    f = tmp_path / "me" / "state" / "applications.csv"
    for i in range(3):
        tracker.upsert(f, f"co{i}", {"Company": f"Co{i}", "Role": "FDE", "Status": "Applied", "Source": "freehire", "Fit": "80", "Applied on": "2026-11-2" + str(i)})
    tracker.upsert(f, "acme", {"Company": "Acme", "Role": "FDE", "Status": "Interviewing", "Source": "referral", "Fit": "70",
                               "Applied on": "2026-11-01", "Last contact": "2026-11-08", "Next action": "Onsite", "Next action date": "2026-11-27"})
    (tmp_path / "me" / "applications" / "acme").mkdir(parents=True)
    (tmp_path / "me" / "applications" / "acme" / "cover-letter.pdf").write_bytes(b"%PDF")
    return tmp_path / "me"


def test_report(pipeline):
    r = report.report(report.load(pipeline / "state" / "applications.csv"), pipeline / "applications", date(2026, 11, 28))
    assert r["all_time"]["sent"] == 4 and r["all_time"]["interview_rate"] == 0.25 and r["all_time"]["noisy"]
    assert r["by_source"]["referral"]["interviews"] == 1
    assert r["by_letter"]["with letter"]["sent"] == 1
    assert r["median_days_to_reply"] == 7
    assert r["follow_ups_due"][0]["company"] == "Acme"
    assert "| Source |" in report.markdown(r)


def test_digest(pipeline):
    (pipeline / "state" / "seen.json").write_text(json.dumps({"x": {"first": "2026-11-26", "status": "ranked", "score": 81, "company": "Sierra", "title": "FDE", "url": "u"}}))
    (pipeline / "state" / "alerts-2026-11-27.json").write_text(json.dumps([{"company": "Anthropic", "title": "FDE", "location": "NYC", "url": "a"}]))
    d = digest.render(digest.collect(pipeline, date(2026, 11, 28), 7), date(2026, 11, 28))
    assert "2 sent" in d["subject"] and "Sierra" in d["text"] and "Anthropic" in d["text"] and "<li>" in d["html"]


def test_mock_trend(tmp_path):
    p = tmp_path / "m.csv"
    for s, r in [(2, "structure=2,depth=1"), (2, "structure=2,depth=2"), (3, "structure=3,depth=2"), (3.5, "structure=4,depth=3")]:
        mocks.log(p, {"date": "2026-11-28", "type": "decomposition", "score": s, "rubric": r})
    t = mocks.trend(list(csv.DictReader(p.open())))["decomposition"]
    assert t["rounds"] == 4 and t["latest"] == 3.5 and t["change_vs_first3"] == pytest.approx(0.5, abs=0.01)
    assert t["weakest"][0]["dimension"] == "depth" and t["ready"] is False


# ------------------------------------------------------------------ practice, registry, portfolio, ATS, countries, plugin

def test_practice_problems_verify():
    r = subprocess.run([PY, str(ROOT / "tools/practice/practice.py"), "verify"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_registry_is_valid_and_catches_mistakes():
    header, rows = validate.read(ROOT / "data" / "companies.csv")
    assert validate.check(rows, header) == []
    bad = [{"name": "A", "ats_vendor": "greenhouse", "ats_board": "a"}, {"name": "A Inc", "ats_vendor": "lever", "ats_board": "a"},
           {"name": "B", "ats_vendor": "workday", "ats_board": "b.wd5/External"}, {"name": "C", "ats_vendor": "nope", "ats_board": "c"}]
    errs = validate.check(bad, validate.HEADER)
    assert any("same company" in e for e in errs) and any("workday" in e for e in errs) and any("unknown vendor" in e for e in errs)


def test_portfolio_site():
    cv = yaml.safe_load((ROOT / "me.example" / "cv.yaml").read_text())
    pf = yaml.safe_load((ROOT / "me.example" / "portfolio.yaml").read_text())
    html = build_site.build(cv, pf)
    assert "<script" not in html and "Selected work" in html and "prefers-color-scheme" in html
    assert "Alex Example" in html and "500 weekly users" in html


@pytest.mark.skipif(not shutil.which("node") or not (ROOT / "tools/scout/dist/scout.mjs").exists(), reason="needs node and the scout bundle")
def test_ats_check_on_rendered_docx(tmp_path):
    subprocess.run([PY, str(ROOT / "tools/cv/render.py"), str(ROOT / "me.example/cv.yaml"), "--out", str(tmp_path / "cv"), "--formats", "docx"], check=True)
    r = subprocess.run([PY, str(ROOT / "tools/cv/ats_check.py"), str(tmp_path / "cv.docx"), "--cv", str(ROOT / "me.example/cv.yaml"), "--json"],
                       capture_output=True, text=True)
    rep = json.loads(r.stdout)
    assert rep["ok"] is True, rep
    assert not any(i["code"] == "non_ascii_date" for i in rep["issues"])


@pytest.mark.parametrize("pack", sorted((ROOT / "data" / "countries").glob("*.yaml")), ids=lambda p: p.stem)
def test_country_packs(pack):
    c = yaml.safe_load(pack.read_text())
    assert c["code"] == pack.stem and c["paper"] in ("a4", "letter") and c["currency"]
    wa = c["work_authorization"]
    assert wa["permits"] and wa["posting_phrases"]["no_sponsorship"]
    for p in wa["permits"]:
        if "pay_minimum" in p:
            assert {"annual", "currency", "since", "source"} <= set(p["pay_minimum"])


def test_render_paper_and_footer(tmp_path):
    subprocess.run([PY, str(ROOT / "tools/cv/render.py"), str(ROOT / "me.example/cv.yaml"), "--out", str(tmp_path / "cv"),
                    "--formats", "docx,tex", "--country", "IT", "--country-footer"], check=True)
    import docx
    d = docx.Document(str(tmp_path / "cv.docx"))
    assert round(d.sections[0].page_width.mm) == 210 and "GDPR" in d.paragraphs[-1].text
    assert "a4paper" in (tmp_path / "cv.tex").read_text()


def test_plugin_is_current_and_paths_rewritten():
    r = subprocess.run([PY, str(ROOT / "tools/plugin/build.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout
    apply_md = (ROOT / "plugin/career-agent/commands/apply.md").read_text()
    assert "${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py" in apply_md and "${CLAUDE_PLUGIN_ROOT}/me/" not in apply_md
    m = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text())
    assert m["plugins"][0]["source"] == "./plugin/career-agent"
    assert json.loads((ROOT / "plugin/career-agent/.claude-plugin/plugin.json").read_text())["version"] == (ROOT / "VERSION").read_text().strip()
