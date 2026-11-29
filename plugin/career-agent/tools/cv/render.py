#!/usr/bin/env python3
"""Render a CV (and optionally a cover letter) from YAML into Word, LaTeX and PDF.

    python tools/cv/render.py me/cv.yaml --out out/cv --formats docx,tex,pdf [--template modern|classic]
    python tools/cv/render.py me/applications/acme_ml-engineer/cv.yaml --out me/applications/acme_ml-engineer/cv
    python tools/cv/render.py --letter letter.yaml --out out/letter --formats docx,pdf

One source, three outputs, so the Word and PDF versions always say the same thing:
  docx  python-docx, ATS-friendly (real text, single column, standard headings)
  tex   a self-contained LaTeX file (article class; no exotic packages)
  pdf   compiled from the .tex with xelatex/pdflatex when available, otherwise converted from the
        .docx with LibreOffice. --pdf-from docx|tex forces one.

The tailored CV for an application is a copy of me/cv.yaml with entries selected, reordered and
reworded by /apply. This script never adds content; it lays out what the YAML says.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

import yaml

try:
    from docx import Document
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Pt, RGBColor, Inches
except ImportError:  # pragma: no cover
    Document = None

TEMPLATES = {
    # accent colour (hex), heading style, body font size
    "modern": {"accent": "1F4E79", "font": "Calibri", "size": 10.5, "tex_font": "lmodern"},
    "classic": {"accent": "000000", "font": "Georgia", "size": 10.5, "tex_font": "times"},
}


# ------------------------------------------------------------------ helpers

def fmt_date(v) -> str:
    if v is None or v == "":
        return ""
    s = str(v)
    if s.lower() in ("present", "now", "current"):
        return "Present"
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    parts = s.split("-")
    if len(parts) >= 2 and parts[1].isdigit() and 1 <= int(parts[1]) <= 12:
        return f"{months[int(parts[1]) - 1]} {parts[0]}"
    return parts[0]


def span(item: dict) -> str:
    a, b = fmt_date(item.get("start")), fmt_date(item.get("end"))
    # Plain hyphen: ATS parsers read "Jan 2020 - Mar 2022" as a range; an en dash trips some of them.
    return f"{a} - {b}" if a and b else a or b


def bullet_text(t) -> str:
    """A YAML bullet written without quotes and containing ': ' parses as a mapping; restore the text."""
    if isinstance(t, dict):
        return "; ".join(f"{k}: {v}" for k, v in t.items())
    return "" if t is None else str(t)


def load(path: str) -> dict:
    with open(path, encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}
    if not isinstance(data, dict) or "basics" not in data:
        sys.exit(f"{path}: expected a CV with a 'basics' section (see me.example/cv.yaml)")
    return data


# ------------------------------------------------------------------ Word

def _rule(paragraph, color: str):
    p = paragraph._p
    ppr = p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    for k, v in (("w:val", "single"), ("w:sz", "6"), ("w:space", "1"), ("w:color", color)):
        bottom.set(qn(k), v)
    bdr.append(bottom)
    ppr.append(bdr)


def _paper(sec, tpl: dict) -> None:
    from docx.shared import Mm
    if tpl.get("paper") == "a4":
        sec.page_width, sec.page_height = Mm(210), Mm(297)


def _footer_docx(doc, tpl: dict) -> None:
    if tpl.get("footer"):
        fp = doc.add_paragraph()
        fp.paragraph_format.space_before = Pt(10)
        r = fp.add_run(str(tpl["footer"]))
        r.font.size = Pt(7.5)
        r.italic = True


def to_docx(cv: dict, out: Path, tpl: dict) -> Path:
    if Document is None:
        sys.exit("python-docx is not installed: pip install python-docx")
    doc = Document()
    sec = doc.sections[0]
    sec.left_margin = sec.right_margin = Inches(0.75)
    sec.top_margin = sec.bottom_margin = Inches(0.6)
    _paper(sec, tpl)
    st = doc.styles["Normal"]
    st.font.name = tpl["font"]
    st.font.size = Pt(tpl["size"])
    st.paragraph_format.space_after = Pt(2)
    accent = RGBColor.from_string(tpl["accent"])
    b = cv["basics"]

    p = doc.add_paragraph()
    r = p.add_run(b.get("name", ""))
    r.bold = True
    r.font.size = Pt(20)
    r.font.color.rgb = accent
    if b.get("headline"):
        hp = doc.add_paragraph()
        hr = hp.add_run(b["headline"])
        hr.font.size = Pt(11.5)
    contact = [b.get("location"), b.get("email"), b.get("phone")] + [l.get("url", "").replace("https://", "") for l in b.get("links", [])]
    doc.add_paragraph(" · ".join(x for x in contact if x))

    def heading(text: str):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(8)
        h.paragraph_format.space_after = Pt(3)
        hr = h.add_run(text.upper())
        hr.bold = True
        hr.font.size = Pt(11)
        hr.font.color.rgb = accent
        _rule(h, tpl["accent"])

    def bullets(items):
        for t in items or []:
            bp = doc.add_paragraph(bullet_text(t), style="List Bullet")
            bp.paragraph_format.space_after = Pt(1)

    if cv.get("summary"):
        heading("Summary")
        doc.add_paragraph(str(cv["summary"]).strip())
    if cv.get("experience"):
        heading("Experience")
        for e in cv["experience"]:
            ep = doc.add_paragraph()
            ep.paragraph_format.space_before = Pt(4)
            er = ep.add_run(f"{e.get('title', '')} — {e.get('company', '')}")
            er.bold = True
            meta = ", ".join(x for x in [e.get("location"), span(e)] if x)
            if meta:
                ep.add_run(f"   {meta}").italic = True
            bullets(e.get("bullets"))
    if cv.get("projects"):
        heading("Projects")
        for pr in cv["projects"]:
            pp = doc.add_paragraph()
            pp.add_run(pr.get("name", "")).bold = True
            if pr.get("url"):
                pp.add_run(f"   {pr['url'].split('//', 1)[-1]}")  # Word: full address, so ATS parsers and readers see it
            bullets(pr.get("bullets"))
    if cv.get("skills"):
        heading("Skills")
        for g in cv["skills"]:
            sp = doc.add_paragraph()
            sp.add_run(f"{g.get('group', '')}: ").bold = True
            sp.add_run(", ".join(g.get("items", [])))
    if cv.get("education"):
        heading("Education")
        for ed in cv["education"]:
            edp = doc.add_paragraph()
            edp.add_run(f"{ed.get('degree', '')} — {ed.get('school', '')}").bold = True
            if span(ed):
                edp.add_run(f"   {span(ed)}").italic = True
            if ed.get("details"):
                dp = doc.add_paragraph(" · ".join(str(d) for d in ed["details"]))
                dp.paragraph_format.space_after = Pt(2)
    for key, title in (("publications", "Research and Publications"), ("certifications", "Certifications"), ("awards", "Awards")):
        if cv.get(key):
            heading(title)
            bullets([c if isinstance(c, str) else c.get("name", "") for c in cv[key]])
    if cv.get("languages"):
        heading("Languages")
        doc.add_paragraph(", ".join(f"{l.get('language')} ({l.get('level')})" for l in cv["languages"]))
    _footer_docx(doc, tpl)
    path = out.with_suffix(".docx")
    doc.save(path)
    return path


# ------------------------------------------------------------------ LaTeX

TEX_SPECIAL = {"\\": r"\textbackslash{}", "&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#", "_": r"\_",
               "{": r"\{", "}": r"\}", "~": r"$\sim$", "^": r"\textasciicircum{}",
               # Typographic characters the T1/lmodern setup can't print directly
               "·": r"\textperiodcentered{}", "’": "'", "‘": "`", "“": "``", "”": "''", "→": r"$\rightarrow$",
               "•": r"\textbullet{}", "…": r"\ldots{}", "×": r"$\times$", "≥": r"$\geq$", "≤": r"$\leq$",
               "\u00a0": "~"}


def link_label(url: str) -> str:
    """Short visible text for a project link: 'GitHub' for repos, else the bare domain."""
    host = url.split("//", 1)[-1].split("/", 1)[0].removeprefix("www.")
    return "GitHub" if host == "github.com" else (host if len(url) > 40 else url.split("//", 1)[-1])


def esc(s) -> str:
    s = "" if s is None else str(s)
    out = "".join(TEX_SPECIAL.get(c, c) for c in s)
    return out.replace("–", "--").replace("—", "---")


def to_tex(cv: dict, out: Path, tpl: dict) -> Path:
    b = cv["basics"]
    L: list[str] = [
        rf"\documentclass[11pt,{tpl.get('paper', 'letter')}paper]{{article}}",
        r"\usepackage[margin=0.7in]{geometry}",
        r"\usepackage[T1]{fontenc}",
        r"\usepackage{lmodern}" if tpl["tex_font"] == "lmodern" else r"\usepackage{mathptmx}",
        r"\usepackage[hidelinks]{hyperref}",
        r"\usepackage{enumitem}",
        r"\usepackage{titlesec}",
        r"\usepackage{xcolor}",
        rf"\definecolor{{accent}}{{HTML}}{{{tpl['accent']}}}",
        r"\pagestyle{empty}",
        r"\setlength{\parindent}{0pt}",
        r"\setlist[itemize]{leftmargin=1.2em,topsep=1pt,itemsep=1pt,parsep=0pt}",
        r"\titleformat{\section}{\color{accent}\large\bfseries\scshape}{}{0em}{}[{\color{accent}\titlerule}]",
        r"\titlespacing*{\section}{0pt}{8pt}{4pt}",
        r"\newcommand{\entry}[4]{\textbf{#1} --- #2 \hfill \textit{#3}\par\vspace{-3pt}#4}",
        r"\begin{document}",
        rf"{{\color{{accent}}\Huge\bfseries {esc(b.get('name'))}}}\\[2pt]",
    ]
    if b.get("headline"):
        L.append(rf"{{\large {esc(b['headline'])}}}\\[2pt]")
    contact = [esc(b.get("location")), esc(b.get("email")), esc(b.get("phone"))]
    contact += [rf"\href{{{l.get('url', '')}}}{{{esc(l.get('url', '').replace('https://', ''))}}}" for l in b.get("links", [])]
    L.append(" $\\cdot$ ".join(x for x in contact if x) + r"\\")

    def items(xs):
        xs = [bullet_text(x) for x in xs or [] if x]
        if not xs:
            return ""
        return "\\begin{itemize}\n" + "\n".join(rf"  \item {esc(x)}" for x in xs) + "\n\\end{itemize}"

    if cv.get("summary"):
        L += [r"\section*{Summary}", esc(str(cv["summary"]).strip())]
    if cv.get("experience"):
        L.append(r"\section*{Experience}")
        for e in cv["experience"]:
            meta = ", ".join(x for x in [e.get("location"), span(e)] if x)
            L.append(rf"\entry{{{esc(e.get('title'))}}}{{{esc(e.get('company'))}}}{{{esc(meta)}}}{{{items(e.get('bullets'))}}}")
            L.append(r"\vspace{3pt}")
    if cv.get("projects"):
        L.append(r"\section*{Projects}")
        for pr in cv["projects"]:
            link = rf"\href{{{pr['url']}}}{{{esc(link_label(pr['url']))}}}" if pr.get("url") else ""
            L.append(rf"\textbf{{{esc(pr.get('name'))}}} \hfill {link}\par\vspace{{-3pt}}{items(pr.get('bullets'))}")
    if cv.get("skills"):
        L.append(r"\section*{Skills}")
        L.append(r"\\ ".join(rf"\textbf{{{esc(g.get('group'))}:}} {esc(', '.join(g.get('items', [])))}" for g in cv["skills"]))
    if cv.get("education"):
        L.append(r"\section*{Education}")
        for ed in cv["education"]:
            L.append(rf"\textbf{{{esc(ed.get('degree'))}}} --- {esc(ed.get('school'))} \hfill \textit{{{esc(span(ed))}}}\\")
            if ed.get("details"):
                L.append(esc(" · ".join(str(d) for d in ed["details"])) + r"\\[2pt]")
    for key, title in (("publications", "Research and Publications"), ("certifications", "Certifications"), ("awards", "Awards")):
        if cv.get(key):
            L += [rf"\section*{{{title}}}", items([c if isinstance(c, str) else c.get("name", "") for c in cv[key]])]
    if cv.get("languages"):
        L += [r"\section*{Languages}", esc(", ".join(f"{l.get('language')} ({l.get('level')})" for l in cv["languages"]))]
    if tpl.get("footer"):
        L += [r"\vfill", rf"{{\footnotesize\itshape {esc(tpl['footer'])}}}"]
    L.append(r"\end{document}")
    path = out.with_suffix(".tex")
    path.write_text("\n".join(L) + "\n", encoding="utf-8")
    return path


# ------------------------------------------------------------------ cover letter

def letter_docx(letter: dict, out: Path, tpl: dict) -> Path:
    doc = Document()
    _paper(doc.sections[0], tpl)
    st = doc.styles["Normal"]
    st.font.name = tpl["font"]
    st.font.size = Pt(11)
    st.paragraph_format.space_after = Pt(8)
    s = letter.get("sender", {})
    h = doc.add_paragraph()
    r = h.add_run(s.get("name", ""))
    r.bold = True
    r.font.size = Pt(14)
    r.font.color.rgb = RGBColor.from_string(tpl["accent"])
    doc.add_paragraph(" · ".join(x for x in [s.get("email"), s.get("phone"), s.get("location")] if x))
    for k in ("date", "recipient"):
        if letter.get(k):
            doc.add_paragraph(str(letter[k]))
    doc.add_paragraph(letter.get("greeting", "Dear Hiring Team,"))
    for para in letter.get("body", []):
        doc.add_paragraph(str(para).strip())
    doc.add_paragraph(letter.get("closing", "Kind regards,"))
    doc.add_paragraph(s.get("name", ""))
    path = out.with_suffix(".docx")
    doc.save(path)
    return path


def letter_tex(letter: dict, out: Path, tpl: dict) -> Path:
    s = letter.get("sender", {})
    L = [rf"\documentclass[11pt,{tpl.get('paper', 'letter')}paper]{{article}}", r"\usepackage[margin=1in]{geometry}", r"\usepackage[T1]{fontenc}",
         r"\usepackage{lmodern}" if tpl["tex_font"] == "lmodern" else r"\usepackage{mathptmx}",
         r"\usepackage{xcolor}", rf"\definecolor{{accent}}{{HTML}}{{{tpl['accent']}}}", r"\pagestyle{empty}",
         r"\setlength{\parindent}{0pt}", r"\setlength{\parskip}{8pt}", r"\begin{document}",
         rf"{{\color{{accent}}\Large\bfseries {esc(s.get('name'))}}}\\",
         " $\\cdot$ ".join(esc(x) for x in [s.get("email"), s.get("phone"), s.get("location")] if x)]
    for k in ("date", "recipient"):
        if letter.get(k):
            L.append(esc(letter[k]))
    L.append(esc(letter.get("greeting", "Dear Hiring Team,")))
    L += [esc(str(p).strip()) for p in letter.get("body", [])]
    L += [esc(letter.get("closing", "Kind regards,")) + r"\\", esc(s.get("name")), r"\end{document}"]
    path = out.with_suffix(".tex")
    path.write_text("\n\n".join(L) + "\n", encoding="utf-8")
    return path


# ------------------------------------------------------------------ PDF

def pdf_from_tex(tex: Path) -> Path | None:
    for engine in ("xelatex", "pdflatex"):
        if shutil.which(engine):
            r = subprocess.run([engine, "-interaction=nonstopmode", "-halt-on-error", tex.name], cwd=tex.parent,
                               capture_output=True, text=True, timeout=120)
            pdf = tex.with_suffix(".pdf")
            for ext in (".aux", ".log", ".out"):
                tex.with_suffix(ext).unlink(missing_ok=True)
            if r.returncode == 0 and pdf.exists():
                return pdf
            sys.stderr.write(r.stdout[-2000:])
    return None


def pdf_from_docx(docx: Path) -> Path | None:
    office = shutil.which("soffice") or shutil.which("libreoffice")
    if not office:
        return None
    subprocess.run([office, "--headless", "--convert-to", "pdf", "--outdir", str(docx.parent), str(docx)],
                   capture_output=True, timeout=180)
    pdf = docx.with_suffix(".pdf")
    return pdf if pdf.exists() else None


def page_count(pdf: Path) -> int | None:
    try:
        data = pdf.read_bytes()
        import re
        return len(re.findall(rb"/Type\s*/Page[^s]", data)) or None
    except OSError:
        return None


# ------------------------------------------------------------------ main

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cv", nargs="?", help="CV YAML (as me/cv.yaml)")
    ap.add_argument("--letter", help="cover letter YAML instead of a CV")
    ap.add_argument("--out", required=True, help="output path without extension")
    ap.add_argument("--formats", default="docx,pdf", help="comma list of docx, tex, pdf")
    ap.add_argument("--template", default="modern", choices=sorted(TEMPLATES))
    ap.add_argument("--pdf-from", choices=["tex", "docx"], help="force the PDF route")
    ap.add_argument("--page-limit", type=int, default=0, help="warn when the PDF is longer")
    ap.add_argument("--country", help="country pack (data/countries/XX.yaml): sets paper size; --footer from the pack with --country-footer")
    ap.add_argument("--country-footer", action="store_true", help="add the country pack's CV footer (e.g. Italy's GDPR consent line)")
    ap.add_argument("--paper", choices=["letter", "a4"], help="override the paper size")
    ap.add_argument("--footer", help="small italic line at the end of the CV")
    a = ap.parse_args()
    tpl = dict(TEMPLATES[a.template])
    if a.country:
        pack = Path(__file__).resolve().parents[2] / "data" / "countries" / f"{a.country.upper().replace('UK', 'GB')}.yaml"
        if pack.exists():
            cp = yaml.safe_load(pack.read_text(encoding="utf-8")) or {}
            tpl["paper"] = cp.get("paper", "letter")
            if a.country_footer and (cp.get("cv") or {}).get("footer"):
                tpl["footer"] = cp["cv"]["footer"]
    if a.paper:
        tpl["paper"] = a.paper
    if a.footer:
        tpl["footer"] = a.footer
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    formats = {f.strip() for f in a.formats.split(",") if f.strip()}
    made: dict[str, str] = {}

    if a.letter:
        data = yaml.safe_load(open(a.letter, encoding="utf-8")) or {}
        mk_docx, mk_tex = (lambda: letter_docx(data, out, tpl)), (lambda: letter_tex(data, out, tpl))
    else:
        if not a.cv:
            ap.error("give a CV YAML or --letter")
        data = load(a.cv)
        mk_docx, mk_tex = (lambda: to_docx(data, out, tpl)), (lambda: to_tex(data, out, tpl))

    docx = mk_docx() if "docx" in formats or ("pdf" in formats and a.pdf_from == "docx") else None
    tex = mk_tex() if "tex" in formats or ("pdf" in formats and a.pdf_from != "docx") else None
    if docx:
        made["docx"] = str(docx)
    if tex and "tex" in formats:
        made["tex"] = str(tex)
    if "pdf" in formats:
        pdf = None
        if a.pdf_from != "docx" and tex:
            pdf = pdf_from_tex(tex)
        if pdf is None:
            docx = docx or mk_docx()
            pdf = pdf_from_docx(docx)
        if pdf:
            made["pdf"] = str(pdf)
            n = page_count(pdf)
            if n:
                made["pages"] = str(n)
            if a.page_limit and n and n > a.page_limit:
                print(f"warning: {n} pages, over the {a.page_limit}-page limit: cut bullets rather than shrinking type",
                      file=sys.stderr)
        else:
            print("warning: no PDF made (install a LaTeX engine or LibreOffice)", file=sys.stderr)
    if tex and "tex" not in formats:
        tex.unlink(missing_ok=True)
    if docx and "docx" not in formats:
        docx.unlink(missing_ok=True)
        made.pop("docx", None)
    print(yaml.safe_dump(made, sort_keys=False).strip())
    return 0


if __name__ == "__main__":
    sys.exit(main())
