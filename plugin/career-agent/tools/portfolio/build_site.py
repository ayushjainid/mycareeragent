#!/usr/bin/env python3
"""Build a one-page portfolio site from me/cv.yaml and me/portfolio.yaml.

    python tools/portfolio/build_site.py [--out out/site] [--cv me/cv.yaml] [--portfolio me/portfolio.yaml]

Writes a single self-contained index.html (no scripts, no external fonts or trackers) that works on
GitHub Pages, Netlify, Cloudflare Pages or any static host, follows the reader's light/dark setting
and prints cleanly. Case studies come from portfolio.yaml; experience and links from cv.yaml.
Nothing is invented: empty fields are left out.
"""
from __future__ import annotations

import argparse
import html
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
E = html.escape

CSS = """
:root{--bg:#fbfaf7;--fg:#1d2228;--muted:#5d6670;--line:#e4e1da;--accent:#1f4e79;--chip:#eef2f6}
@media (prefers-color-scheme:dark){:root{--bg:#121417;--fg:#e8e6e1;--muted:#9aa3ad;--line:#2a2e34;--accent:#8fb8e3;--chip:#1d2329}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.6 ui-sans-serif,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{max-width:760px;margin:0 auto;padding:64px 24px 96px}
header h1{font:600 2.4rem/1.1 ui-serif,Georgia,"Times New Roman",serif;margin:0 0 6px;letter-spacing:-.01em}
.headline{color:var(--muted);margin:0 0 18px;font-size:1.1rem}
.links{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0;padding:0;list-style:none}
a{color:var(--accent);text-underline-offset:3px}
.summary{font-size:1.08rem;margin:28px 0 0}
h2{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:56px 0 18px;padding-bottom:8px;border-bottom:1px solid var(--line)}
.case{margin:0 0 40px}
.case h3{font:600 1.35rem/1.25 ui-serif,Georgia,serif;margin:0 0 4px}
.meta{color:var(--muted);font-size:.92rem;margin:0 0 12px}
.result{border-left:3px solid var(--accent);padding:2px 0 2px 14px;margin:14px 0}
.case dl{display:grid;grid-template-columns:7.5rem 1fr;gap:6px 16px;margin:12px 0}
.case dt{color:var(--muted);font-size:.9rem}.case dd{margin:0}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;padding:0;list-style:none}
.chips li{background:var(--chip);border-radius:999px;padding:2px 10px;font-size:.82rem}
.job{display:grid;grid-template-columns:1fr auto;gap:2px 16px;margin:0 0 14px}
.job .when{color:var(--muted);font-size:.92rem;white-space:nowrap}
.job .what{grid-column:1/-1;color:var(--muted);font-size:.95rem}
footer{margin-top:64px;color:var(--muted);font-size:.85rem}
@media (max-width:560px){main{padding-top:40px}.case dl{grid-template-columns:1fr}.job{grid-template-columns:1fr}}
@media print{:root{--bg:#fff;--fg:#000;--muted:#444;--accent:#000}main{padding:0}a{text-decoration:none}h2{margin-top:28px}}
"""


def fmt(d) -> str:
    s = str(d or "")
    if s.lower() == "present":
        return "Present"
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    if len(s) >= 7 and s[4] == "-":
        return f"{months[int(s[5:7]) - 1]} {s[:4]}"
    return s


def build(cv: dict, pf: dict) -> str:
    b = cv.get("basics") or {}
    name = b.get("name") or "Portfolio"
    links = [(l.get("label"), l.get("url")) for l in b.get("links") or [] if l.get("url")]
    if b.get("email") and pf.get("show_email", True):
        links.append(("Email", f"mailto:{b['email']}"))
    out = ["<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">",
           "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">",
           f"<title>{E(name)}{' · ' + E(b['headline']) if b.get('headline') else ''}</title>",
           f"<meta name=\"description\" content=\"{E(pf.get('tagline') or b.get('headline') or '')}\">",
           f"<style>{CSS}</style></head><body><main>",
           f"<header><h1>{E(name)}</h1>"]
    if pf.get("tagline") or b.get("headline"):
        out.append(f"<p class=\"headline\">{E(pf.get('tagline') or b.get('headline'))}</p>")
    if links:
        out.append("<ul class=\"links\">" + "".join(f"<li><a href=\"{E(u)}\">{E(l or u)}</a></li>" for l, u in links) + "</ul>")
    about = pf.get("about") or cv.get("summary")
    if about:
        out.append(f"<p class=\"summary\">{E(str(about).strip())}</p>")
    out.append("</header>")

    # A case study marked status: planned... isn't real yet, so it stays off the site.
    cases = [c for c in pf.get("case_studies") or [] if not str(c.get("status") or "").lower().startswith("planned")]
    if cases:
        out.append("<section><h2>Selected work</h2>")
        for c in cases:
            out.append(f"<article class=\"case\" id=\"{E(c.get('slug') or '')}\"><h3>{E(c.get('title', ''))}</h3>")
            meta = " · ".join(str(x) for x in [c.get("role"), c.get("org"), c.get("when")] if x)
            if meta:
                out.append(f"<p class=\"meta\">{E(meta)}</p>")
            if c.get("result"):
                out.append(f"<p class=\"result\">{E(c['result'])}</p>")
            rows = [(k, c.get(k)) for k in ("problem", "approach", "my_part") if c.get(k)]
            if rows:
                label = {"problem": "Problem", "approach": "Approach", "my_part": "My part"}
                out.append("<dl>" + "".join(f"<dt>{label[k]}</dt><dd>{E(str(v).strip())}</dd>" for k, v in rows) + "</dl>")
            if c.get("links"):
                out.append("<p>" + " · ".join(f"<a href=\"{E(l['url'])}\">{E(l.get('label') or l['url'])}</a>" for l in c["links"] if l.get("url")) + "</p>")
            if c.get("stack"):
                out.append("<ul class=\"chips\">" + "".join(f"<li>{E(t)}</li>" for t in c["stack"]) + "</ul>")
            out.append("</article>")
        out.append("</section>")

    exp = cv.get("experience") or []
    if exp and pf.get("show_experience", True):
        out.append("<section><h2>Experience</h2>")
        for e in exp:
            when = " - ".join(x for x in [fmt(e.get("start")), fmt(e.get("end"))] if x)
            out.append(f"<div class=\"job\"><strong>{E(e.get('title', ''))}, {E(e.get('company', ''))}</strong><span class=\"when\">{E(when)}</span>")
            if e.get("bullets"):
                out.append(f"<span class=\"what\">{E(str(e['bullets'][0]))}</span>")
            out.append("</div>")
        out.append("</section>")

    writing = pf.get("writing") or []
    if writing:
        out.append("<section><h2>Writing and talks</h2><ul>" + "".join(
            f"<li><a href=\"{E(w['url'])}\">{E(w.get('title') or w['url'])}</a>{' · ' + E(w['where']) if w.get('where') else ''}</li>" for w in writing if w.get("url")) + "</ul></section>")
    out.append(f"<footer>{E(name)}{' · ' + E(b['location']) if b.get('location') else ''}</footer></main></body></html>")
    return "\n".join(out)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cv", type=Path, default=me_dir() / "cv.yaml")
    ap.add_argument("--portfolio", type=Path, default=me_dir() / "portfolio.yaml")
    ap.add_argument("--out", type=Path, default=ROOT / "out" / "site")
    a = ap.parse_args(argv)
    if not a.cv.exists():
        print(f"No {a.cv}: run /setup first.", file=sys.stderr)
        return 2
    cv = yaml.safe_load(a.cv.read_text()) or {}
    pf = yaml.safe_load(a.portfolio.read_text()) if a.portfolio.exists() else {}
    a.out.mkdir(parents=True, exist_ok=True)
    (a.out / "index.html").write_text(build(cv, pf or {}), encoding="utf-8")
    print(a.out / "index.html")
    return 0


if __name__ == "__main__":
    sys.exit(main())
