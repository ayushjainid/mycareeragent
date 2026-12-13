#!/usr/bin/env python3
"""A base CV per role family: three or so approved starting points (e.g. forward-deployed, solutions,
applied AI) so each application is tailored from the closest one instead of from scratch.

    python tools/cv/bases.py init forward-deployed --headline "Forward deployed engineer · applied AI" --skills "Languages,AI/ML" --lead "MCG,Roku"
    python tools/cv/bases.py build forward-deployed [--out me/cv-bases/forward-deployed.cv.yaml]
    python tools/cv/bases.py check [<family>]          everything in a base must come from me/cv.yaml
    python tools/cv/bases.py pick posting.md [--title "Forward Deployed Engineer"]   nearest approved base
    python tools/cv/bases.py approve <family>

A base is a recipe (me/cv-bases/<family>.yaml), not a new CV: which experience bullets lead and in what
order, how many per job, which skill groups first, which projects, and a headline. `build` applies it to
me/cv.yaml and writes a full cv.yaml-shaped file that tools/cv/render.py renders. It only selects and
reorders; the headline and summary must be approved by you, and `check` flags any text not in cv.yaml.
"""
from __future__ import annotations

import argparse
import copy
import json
import re
import sys
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

FAMILIES = [(n, re.compile(rx, re.I)) for n, rx in json.loads((ROOT / "data" / "title_families.json").read_text())["families"]]


def kind(title: str) -> str:
    for n, rx in FAMILIES:
        if rx.search(title or ""):
            return n
    return "other"


def bases_dir(me: Path) -> Path:
    return me / "cv-bases"


def load_recipe(me: Path, family: str) -> dict:
    p = bases_dir(me) / f"{family}.yaml"
    if not p.exists():
        raise SystemExit(f"no base '{family}': create it with `bases.py init {family} …`")
    return yaml.safe_load(p.read_text()) or {}


def _matches(text: str, needles: list[str]) -> int:
    t = text.lower()
    return sum(1 for n in needles if n.lower() in t)


def build(cv: dict, recipe: dict) -> dict:
    """Apply a recipe: reorder bullets (lead phrases first), trim per job, order skill groups and projects."""
    out = copy.deepcopy(cv)
    lead = recipe.get("lead") or []
    per_job = recipe.get("bullets_per_job") or {}
    for job in out.get("experience") or []:
        bullets = list(job.get("bullets") or [])
        ranked = sorted(range(len(bullets)), key=lambda i: (-_matches(bullets[i], lead), i))
        keep = per_job.get(job.get("company"), recipe.get("max_bullets"))
        job["bullets"] = [bullets[i] for i in ranked][: keep or len(bullets)]
    order = recipe.get("skills_order") or []
    if order and isinstance(out.get("skills"), list):
        pos = {g.lower(): i for i, g in enumerate(order)}
        out["skills"] = sorted(out["skills"], key=lambda g: pos.get(str(g.get("group", "")).lower(), len(pos)))
    projects = recipe.get("projects")
    if projects is not None and isinstance(out.get("projects"), list):
        names = [p.lower() for p in projects]
        out["projects"] = [p for p in out["projects"] if any(n in str(p.get("name") or p.get("title") or "").lower() for n in names)]
    if recipe.get("headline"):
        out.setdefault("basics", {})["headline"] = recipe["headline"]
    if recipe.get("summary"):
        out["summary"] = recipe["summary"]
    out["_base"] = {"family": recipe.get("family"), "approved": recipe.get("approved")}
    return out


def check(cv: dict, recipe: dict) -> list[str]:
    """Text the base adds (headline, summary) must be built from words in cv.yaml/profile, and numbers must exist there."""
    issues = []
    facts = yaml.safe_dump(cv, allow_unicode=True).replace(",", "").lower()
    for field in ("headline", "summary"):
        text = str(recipe.get(field) or "")
        for m in re.finditer(r"\d[\d,.]*\s*(%|k|m|\+)?", text, re.I):
            core = re.sub(r"[^\d.]", "", m.group(0))
            if len(core.replace(".", "")) >= 1 and core not in facts:
                issues.append(f"{field}: '{m.group(0).strip()}' isn't in cv.yaml")
    companies = {str(j.get("company")) for j in cv.get("experience") or []}
    for c in (recipe.get("bullets_per_job") or {}):
        if c not in companies:
            issues.append(f"bullets_per_job names '{c}', which isn't an employer in cv.yaml")
    if not recipe.get("approved"):
        issues.append("not approved yet: read the built CV and run `bases.py approve` when every line is right")
    return issues


def pick(me: Path, posting: str, title: str = "") -> dict:
    """The approved base whose family matches the title, else the one whose lead phrases best match the posting."""
    recipes = [yaml.safe_load(p.read_text()) or {} for p in sorted(bases_dir(me).glob("*.yaml")) if not p.name.endswith(".cv.yaml")]
    approved = [r for r in recipes if r.get("approved")]
    pool = approved or recipes
    if not pool:
        return {"family": None, "why": "no bases yet: tailor from cv.yaml, or create one with `bases.py init`"}
    fam = kind(title) if title else None
    by_family = [r for r in pool if r.get("family") == fam]
    if by_family:
        r = by_family[0]
        why = f"title is a {fam} role"
    else:
        r = max(pool, key=lambda x: _matches(posting, (x.get("lead") or []) + (x.get("keywords") or [])))
        why = "closest match on its lead topics and keywords"
    return {"family": r.get("family"), "approved": bool(r.get("approved")), "why": why}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    it = sub.add_parser("init"); it.add_argument("family"); it.add_argument("--headline", default=""); it.add_argument("--skills", default="")
    it.add_argument("--lead", default=""); it.add_argument("--keywords", default=""); it.add_argument("--max-bullets", type=int, default=5)
    bd = sub.add_parser("build"); bd.add_argument("family"); bd.add_argument("--out", type=Path)
    ck = sub.add_parser("check"); ck.add_argument("family", nargs="?")
    pk = sub.add_parser("pick"); pk.add_argument("posting", type=Path); pk.add_argument("--title", default="")
    apv = sub.add_parser("approve"); apv.add_argument("family")
    sub.add_parser("list")
    a = ap.parse_args(argv)
    cv = yaml.safe_load((a.me / "cv.yaml").read_text()) if (a.me / "cv.yaml").exists() else {}
    bases_dir(a.me).mkdir(parents=True, exist_ok=True)
    split = lambda s: [x.strip() for x in s.split(",") if x.strip()]  # noqa: E731
    if a.cmd == "init":
        r = {"family": a.family, "headline": a.headline, "summary": "", "lead": split(a.lead), "keywords": split(a.keywords),
             "skills_order": split(a.skills), "projects": None, "max_bullets": a.max_bullets, "bullets_per_job": {}, "approved": None}
        (bases_dir(a.me) / f"{a.family}.yaml").write_text(yaml.safe_dump(r, sort_keys=False, allow_unicode=True))
        print(f"me/cv-bases/{a.family}.yaml created (not approved). Build it and read it: bases.py build {a.family}")
    elif a.cmd == "build":
        r = load_recipe(a.me, a.family)
        out = a.out or bases_dir(a.me) / f"{a.family}.cv.yaml"
        out.write_text(yaml.safe_dump(build(cv, r), sort_keys=False, allow_unicode=True, width=120))
        print(f"{out}\nRender: python3 tools/cv/render.py {out} --out out/base-{a.family} --formats docx,pdf")
        for i in check(cv, r):
            print(f"- {i}")
    elif a.cmd == "check":
        fams = [a.family] if a.family else [p.stem for p in bases_dir(a.me).glob("*.yaml") if not p.name.endswith(".cv.yaml")]
        bad = 0
        for f in fams:
            issues = check(cv, load_recipe(a.me, f))
            bad += len(issues)
            print(f"{f}: " + ("ok" if not issues else "; ".join(issues)))
        return 1 if bad else 0
    elif a.cmd == "pick":
        print(json.dumps(pick(a.me, a.posting.read_text(), a.title)))
    elif a.cmd == "approve":
        p = bases_dir(a.me) / f"{a.family}.yaml"
        r = load_recipe(a.me, a.family)
        r["approved"] = date.today().isoformat()
        p.write_text(yaml.safe_dump(r, sort_keys=False, allow_unicode=True))
        print(f"{a.family} approved {r['approved']}")
    else:
        for p in sorted(bases_dir(a.me).glob("*.yaml")):
            if not p.name.endswith(".cv.yaml"):
                r = yaml.safe_load(p.read_text()) or {}
                print(f"{r.get('family'):<18} {'approved ' + str(r['approved']) if r.get('approved') else 'draft':<20} {r.get('headline') or ''}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
