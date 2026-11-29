#!/usr/bin/env python3
"""STAR story bank: which interview questions your stories cover, and where you have none.

    python tools/insights/stories.py coverage [--json]     every competency and question, the best story for it, and gaps
    python tools/insights/stories.py seeds                 candidate stories from CV bullets with numbers (to build with you)
    python tools/insights/stories.py check                 stories missing a part, unconfirmed, or with numbers not in the CV/profile

Stories live in me/stories.yaml; the question bank is data/questions/behavioral.yaml (plus
me/questions.yaml if you add your own).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

PARTS = ("situation", "task", "action", "result")


def load_bank(me: Path) -> dict:
    bank = yaml.safe_load((ROOT / "data" / "questions" / "behavioral.yaml").read_text())
    mine = me / "questions.yaml"
    if mine.exists():
        extra = yaml.safe_load(mine.read_text()) or {}
        bank["questions"] += extra.get("questions") or []
    return bank


def coverage(stories: list[dict], bank: dict) -> dict:
    comp = bank["competencies"]
    by_comp = {c: [s["id"] for s in stories if c in (s.get("tags") or [])] for c in comp}
    use: dict[str, int] = {}
    qs = []
    for q in bank["questions"]:
        # Best tag overlap first; on a tie, the story used least so far, so one story isn't the answer to everything.
        scored = sorted(((-len(set(q["tags"]) & set(s.get("tags") or [])), use.get(s["id"], 0), s["id"]) for s in stories))
        best = [sid for n, _, sid in scored if n < 0][:2]
        for sid in best[:1]:
            use[sid] = use.get(sid, 0) + 1
        qs.append({"q": q["q"], "tags": q["tags"], "stories": best})
    gaps = [c for c, ids in by_comp.items() if not ids]
    thin = [c for c, ids in by_comp.items() if len(ids) == 1]
    overused = [sid for sid, n in use.items() if n >= max(4, len(bank["questions"]) // 4)]
    return {"stories": len(stories), "competencies": by_comp, "gaps": gaps, "thin": thin, "overused": overused,
            "questions_without_story": [q["q"] for q in qs if not q["stories"]], "questions": qs}


NUM = re.compile(r"[$~]?\d[\d,.]*\s*(%|k|K|M|x|\+)?")


def seeds(cv: dict) -> list[dict]:
    out = []
    for i, e in enumerate(cv.get("experience") or []):
        for j, b in enumerate(e.get("bullets") or []):
            if NUM.search(str(b)):
                out.append({"from": f"experience[{i}].bullets[{j}]", "company": e.get("company"), "title": e.get("title"), "bullet": str(b),
                            "ask": "What was the situation and why did it matter? What exactly did you do (not the team)? What would you do differently?"})
    return out


def check(stories: list[dict], facts_text: str) -> list[str]:
    issues = []
    facts = facts_text.replace(",", "")
    for s in stories:
        sid = s.get("id", "?")
        for p in PARTS:
            if not str(s.get(p) or "").strip():
                issues.append(f"{sid}: no {p}")
        if not s.get("confirmed"):
            issues.append(f"{sid}: not confirmed by you yet")
        for m in NUM.finditer(" ".join(str(s.get(p) or "") for p in PARTS)):
            n = m.group(0).strip(" $~").replace(",", "")
            core = re.sub(r"[^\d.]", "", n)
            if core and len(core) >= 2 and core not in facts:
                issues.append(f"{sid}: '{m.group(0).strip()}' isn't in cv.yaml or profile.md (add it there, or remove it)")
    return issues


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("cmd", choices=["coverage", "seeds", "check"])
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    sp = a.me / "stories.yaml"
    stories = (yaml.safe_load(sp.read_text()) or {}).get("stories") or [] if sp.exists() else []
    if a.cmd == "seeds":
        cv = yaml.safe_load((a.me / "cv.yaml").read_text()) if (a.me / "cv.yaml").exists() else {}
        print(json.dumps(seeds(cv or {}), indent=1))
        return 0
    if a.cmd == "check":
        facts = "".join(p.read_text() for p in (a.me / "cv.yaml", a.me / "profile.md") if p.exists())
        issues = check(stories, facts)
        print("\n".join(issues) if issues else f"{len(stories)} stories, no problems")
        return 1 if issues else 0
    r = coverage(stories, load_bank(a.me))
    if a.json:
        print(json.dumps(r, indent=1))
        return 0
    print(f"{r['stories']} stories")
    for c, ids in r["competencies"].items():
        print(f"  {c:<20} {', '.join(ids) if ids else '— GAP'}")
    if r["overused"]:
        print("Leaning hard on: " + ", ".join(r["overused"]) + " (interviewers notice; spread the load)")
    if r["questions_without_story"]:
        print("No story yet for:\n  - " + "\n  - ".join(r["questions_without_story"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
