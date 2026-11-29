#!/usr/bin/env python3
"""Check what an applicant-tracking system will read from a rendered CV.

    python tools/cv/ats_check.py out/cv.pdf --cv me/cv.yaml [--posting me/applications/<key>/posting.md] [--max-pages 2]
    python tools/cv/ats_check.py out/cv.docx --cv me/cv.yaml

Extracts the text layer the way ATS parsers do (pdftotext, else pypdf; python-docx for Word), then
runs the deterministic checker (`scout ats`): selectable text present, contact details parse, every
employer and school survives extraction, date ranges use plain hyphens, page count, and which of the
posting's skills are visible. Also flags reading-order problems: section headings out of order or
two-column layouts that interleave lines.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
SCOUT = ROOT / "tools" / "scout" / "dist" / "scout.mjs"
SECTIONS = ["summary", "experience", "projects", "skills", "education"]


def extract(path: Path) -> tuple[str, int | None, str]:
    if path.suffix.lower() == ".docx":
        import docx
        d = docx.Document(str(path))
        return "\n".join(p.text for p in d.paragraphs), None, "python-docx"
    if shutil.which("pdftotext"):
        text = subprocess.run(["pdftotext", "-layout", str(path), "-"], capture_output=True, text=True, check=True).stdout
        pages = None
        if shutil.which("pdfinfo"):
            info = subprocess.run(["pdfinfo", str(path)], capture_output=True, text=True).stdout
            m = re.search(r"^Pages:\s+(\d+)", info, re.M)
            pages = int(m.group(1)) if m else None
        return text, pages, "pdftotext"
    from pypdf import PdfReader
    r = PdfReader(str(path))
    return "\n".join(p.extract_text() or "" for p in r.pages), len(r.pages), "pypdf"


def required_strings(cv_path: Path) -> list[str]:
    import yaml
    cv = yaml.safe_load(cv_path.read_text()) or {}
    b = cv.get("basics") or {}
    req = [b.get("name"), b.get("email")]
    req += [e.get("company") for e in cv.get("experience") or []]
    req += [e.get("school") for e in cv.get("education") or []]
    seen, out = set(), []
    for r in req:
        if r and r not in seen:
            seen.add(r)
            out.append(str(r))
    return out


def reading_order(text: str) -> list[str]:
    """Section headings should appear once and in a sensible order; two-column layouts break both."""
    issues = []
    lines = [l.strip().lower() for l in text.splitlines() if l.strip()]
    pos = {s: next((i for i, l in enumerate(lines) if l == s or l.startswith(s + " ")), None) for s in SECTIONS}
    exp, edu = pos.get("experience"), pos.get("education")
    if exp is None:
        issues.append("No 'Experience' heading found as its own line: some ATS won't split your history into jobs.")
    wide_gaps = sum(1 for l in text.splitlines() if re.search(r"\S {6,}\S", l) and not re.search(r"\d{4}\s*$", l))
    if wide_gaps > 8:
        issues.append(f"{wide_gaps} lines have large internal gaps: this may be a two-column layout that ATS read across columns.")
    if edu is not None and exp is not None and edu < exp and edu > 5:
        issues.append("Education comes before Experience: fine for new grads, unusual at senior level.")
    return issues


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file", type=Path)
    ap.add_argument("--cv", type=Path, default=me_dir() / "cv.yaml")
    ap.add_argument("--posting", type=Path)
    ap.add_argument("--min-pages", type=int, default=1)
    ap.add_argument("--max-pages", type=int, default=2)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)

    text, pages, how = extract(a.file)
    req = required_strings(a.cv) if a.cv.exists() else []
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        f.write(text)
        tpath = f.name
    cmd = ["node", str(SCOUT), "ats", "--text", tpath, "--min-pages", str(a.min_pages), "--max-pages", str(a.max_pages), "--required", "|".join(req)]
    if pages is not None:
        cmd += ["--pages", str(pages)]
    if a.posting:
        cmd += ["--posting", str(a.posting)]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stderr.strip(), file=sys.stderr)
        return res.returncode
    report = json.loads(res.stdout)
    report["extractor"] = how
    report["pages"] = pages
    report["reading_order"] = reading_order(text)
    Path(tpath).unlink(missing_ok=True)
    if a.json:
        print(json.dumps(report, indent=1))
    else:
        cov = report.get("keywordCoverage")
        print(f"{'PASS' if report['ok'] else 'FAIL'} · {report['chars']} characters via {how}"
              + (f" · {pages} page{'s' if pages != 1 else ''}" if pages else "")
              + (f" · posting skills visible: {round(cov * 100)}%" if cov is not None else ""))
        for i in report["issues"]:
            print(f"  {i['severity'].upper():<7} {i['detail']}")
        for x in report["reading_order"]:
            print(f"  WARNING {x}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
