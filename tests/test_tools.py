"""Tests for the Python tools and for the framework's own consistency. Run: python -m pytest tests"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
sys.path.insert(0, str(ROOT / "tools" / "cv"))

import render  # noqa: E402
import tracker  # noqa: E402


# ------------------------------------------------------------------ CV renderer

def test_example_cv_renders_docx_and_tex(tmp_path):
    out = tmp_path / "cv"
    subprocess.run([sys.executable, str(ROOT / "tools/cv/render.py"), str(ROOT / "me.example/cv.yaml"),
                    "--out", str(out), "--formats", "docx,tex"], check=True)
    assert (tmp_path / "cv.docx").stat().st_size > 5000
    tex = (tmp_path / "cv.tex").read_text()
    assert r"\begin{document}" in tex and r"\end{document}" in tex
    assert "Alex Example" in tex


def test_unquoted_bullet_with_colon_is_kept_as_text():
    # YAML turns `- Foo: bar` into a mapping; the renderer must print it as text, not a dict.
    assert render.bullet_text({"Foo": "bar"}) == "Foo: bar"
    assert render.bullet_text("plain") == "plain"


def test_latex_escaping():
    assert render.esc("R&D 100% $5 #1 a_b") == r"R\&D 100\% \$5 \#1 a\_b"
    assert render.esc("2019–2021 — x") == "2019--2021 --- x"


def test_example_cv_matches_schema():
    cv = yaml.safe_load((ROOT / "me.example/cv.yaml").read_text())
    assert {"basics", "experience", "skills", "education"} <= set(cv)
    for e in cv["experience"]:
        assert {"company", "title", "start", "bullets"} <= set(e)
        assert all(isinstance(b, str) for b in e["bullets"]), "quote bullets that contain ': '"


@pytest.mark.skipif(not (shutil.which("xelatex") or shutil.which("pdflatex") or shutil.which("soffice")),
                    reason="no PDF engine installed")
def test_pdf(tmp_path):
    subprocess.run([sys.executable, str(ROOT / "tools/cv/render.py"), str(ROOT / "me.example/cv.yaml"),
                    "--out", str(tmp_path / "cv"), "--formats", "pdf"], check=True)
    assert (tmp_path / "cv.pdf").read_bytes()[:4] == b"%PDF"


# ------------------------------------------------------------------ tracker

def test_tracker_upsert_status_and_injection(tmp_path):
    f = tmp_path / "a.csv"
    tracker.upsert(f, "acme__eng", {"Company": "Acme", "Role": "Eng", "Status": "Applied", "Notes": "=HYPERLINK(x)"})
    tracker.upsert(f, "acme__eng", {"Fit": "80"})
    rows = tracker.read(f)
    assert len(rows) == 1
    r = rows[0]
    assert r["Status"] == "Applied" and r["Fit"] == "80" and r["Applied on"]
    assert r["Notes"].startswith("'=")
    with pytest.raises(SystemExit):
        tracker.upsert(f, "acme__eng", {"Status": "Ghosted"})


def test_tracker_template_builds(tmp_path):
    pytest.importorskip("openpyxl")
    p = tracker.template(tmp_path / "t.xlsx")
    from openpyxl import load_workbook
    wb = load_workbook(p)
    assert wb.sheetnames == ["Dashboard", "Applications", "Follow-ups", "Lists"]
    assert [c.value for c in wb["Applications"][1]] == tracker.HEADERS


def test_sheet_spec_is_consistent():
    import sheet_spec
    spec = sheet_spec.build()
    heads = spec["values"][0]["values"][0]
    assert heads == tracker.HEADERS
    lists = spec["values"][1]["values"]
    assert [r[0] for r in lists[1:]] == tracker.STATUS_NAMES
    # every formula on the dashboard points at the Applications tab or Lists, never at a typed number
    dash = [c for row in spec["values"][2]["values"] for c in row if isinstance(c, str) and c.startswith("=")]
    assert dash and all(("Applications!" in c) or ("Lists!" in c) or re.match(r"=(SUM|IF)\(", c) for c in dash)
    for req in spec["format"]:
        for v in req.values():
            fields = v.get("fields") if isinstance(v, dict) else None
            assert not (fields and "(" in fields), "field masks must not use parentheses"


# ------------------------------------------------------------------ framework consistency

COMMANDS = sorted((ROOT / ".claude/commands").glob("*.md"))
SKILLS = sorted((ROOT / ".claude/skills/career-agent").glob("*.md"))


def frontmatter(p: Path) -> dict:
    m = re.match(r"^---\n(.*?)\n---\n", p.read_text(), re.S)
    return yaml.safe_load(m.group(1)) if m else {}


@pytest.mark.parametrize("p", COMMANDS, ids=lambda p: p.name)
def test_commands_have_descriptions(p):
    assert frontmatter(p).get("description"), f"{p.name} needs a description in its frontmatter"


def test_claude_md_lists_every_command():
    text = (ROOT / "CLAUDE.md").read_text()
    for p in COMMANDS:
        assert f"/{p.stem}" in text, f"CLAUDE.md doesn't mention /{p.stem}"


@pytest.mark.parametrize("p", COMMANDS + SKILLS + [ROOT / "CLAUDE.md", ROOT / "README.md"], ids=lambda p: p.name)
def test_referenced_repo_paths_exist(p):
    text = p.read_text()
    for ref in set(re.findall(r"`((?:tools|\.claude|me\.example|data|docs)/[^`\s<>*]+)`", text)):
        ref = ref.rstrip(".,:;)")
        assert (ROOT / ref).exists(), f"{p.name} references missing path {ref}"


def test_skill_index_links_resolve():
    idx = (ROOT / ".claude/skills/career-agent/SKILL.md").read_text()
    for link in re.findall(r"\]\(([^)]+\.md)\)", idx):
        assert (ROOT / ".claude/skills/career-agent" / link).exists()


def test_me_is_never_committed():
    ignore = (ROOT / ".gitignore").read_text().splitlines()
    assert "me/" in ignore or "/me/" in ignore


def test_scout_bundle_is_current():
    dist = ROOT / "tools/scout/dist/scout.mjs"
    assert dist.exists(), "run: cd tools/scout && npm ci && npm run build"
    newest = max(p.stat().st_mtime for p in (ROOT / "tools/scout/src").rglob("*.ts"))
    assert dist.stat().st_mtime >= newest - 2, "dist/scout.mjs is older than src: npm run build"
