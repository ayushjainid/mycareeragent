#!/usr/bin/env python3
"""Interview-day packet: one page to read the morning of a round.

    python tools/insights/packet.py <application key> --round "technical screen" [--when "Tue 2pm ET"] [--with "Jane Doe (EM)"]

Pulls from what already exists, and says what's missing:
  me/applications/<key>/posting.md            role, must-haves
  me/applications/<key>/interview-*.md        the prep pack (/interview)
  me/research/<company-slug>.md               the research brief (/research)
  me/applications/<key>/interviewers.md       public work of the people you'll meet (/interviewers)
  me/research/loops/ or data/loops/           what this round grades (/loop)
  me/stories.yaml                             the three stories that fit this round
Writes me/applications/<key>/dayof-<round>.md and prints it.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common.paths import me_dir  # noqa: E402
import loops  # noqa: E402

ROUND_TAGS = {
    "behavioral": ["ownership", "conflict", "failure", "influence", "impact"],
    "hiring manager": ["ownership", "impact", "motivation", "leadership"],
    "recruiter": ["motivation", "impact"],
    "customer": ["customer-obsession", "communication", "ambiguity", "influence"],
    "decomposition": ["ambiguity", "customer-obsession", "prioritization"],
    "system design": ["technical-depth", "prioritization"],
    "technical": ["technical-depth", "delivery"],
    "coding": ["technical-depth"],
    "presentation": ["communication", "impact"],
}


def section(md: str, *names: str, limit: int = 8) -> list[str]:
    """Bullet or numbered lines under the first heading containing any of `names`."""
    lines = md.splitlines()
    for i, l in enumerate(lines):
        if l.startswith("#") and any(n.lower() in l.lower() for n in names):
            out = []
            for m in lines[i + 1:]:
                if m.startswith("#"):
                    break
                if re.match(r"\s*([-*]|\d+\.)\s+", m):
                    out.append(re.sub(r"^\s*([-*]|\d+\.)\s+", "", m).strip())
            return out[:limit]
    return []


def stories_for(round_name: str, stories: list[dict], k: int = 3) -> list[dict]:
    tags = next((v for key, v in ROUND_TAGS.items() if key in round_name.lower()), ["impact", "ownership", "technical-depth"])
    ranked = sorted(stories, key=lambda s: -len(set(tags) & set(s.get("tags") or [])))
    return [s for s in ranked if set(tags) & set(s.get("tags") or [])][:k]


def build(key: str, round_name: str, when: str | None, who: str | None, me: Path) -> tuple[str, list[str]]:
    app = me / "applications" / key
    missing: list[str] = []
    posting = (app / "posting.md").read_text() if (app / "posting.md").exists() else ""
    if not posting:
        missing.append("posting.md (run /apply or save the posting)")
    title = next((l[2:].strip() for l in posting.splitlines() if l.startswith("# ")), key)
    company = key.split("__")[0].replace("-", " ").title()
    try:  # the tracker has the real company name; the key is only a slug
        sys.path.insert(0, str(ROOT / "tools" / "tracker"))
        import tracker
        row = next((r for r in tracker.read(me / "state" / "applications.csv") if r["Key"] == key), None)
        if row and row.get("Company"):
            company = row["Company"]
            if title == key and row.get("Role"):
                title = f"{row['Role']} — {company}"
    except Exception:  # noqa: BLE001
        pass
    packs = sorted(app.glob("interview-*.md"))
    pack = next((p for p in packs if loops.slug(round_name).split("-")[0] in p.stem), packs[0] if packs else None)
    prep = pack.read_text() if pack else ""
    if not pack:
        missing.append("a prep pack (/interview)")
    brief_p = me / "research" / f"{loops.slug(company)}.md"
    brief = brief_p.read_text() if brief_p.exists() else ""
    if not brief:
        missing.append(f"a research brief (/research {company})")
    st_p = me / "stories.yaml"
    stories = (yaml.safe_load(st_p.read_text()) or {}).get("stories") or [] if st_p.exists() else []
    if not stories:
        missing.append("stories (/stories)")
    loop = next((x for x in loops.load(me) if loops.slug(company) in loops.slug(str(x["company"]))), None)
    stage = None
    if loop:
        stage = next((s for s in loop["stages"] if any(w in s["name"].lower() for w in round_name.lower().split())), None)

    out = [f"# {company}: {round_name}", f"**{title}**" + (f" · {when}" if when else "") + (f" · with {who}" if who else ""), ""]
    if stage:
        out += [f"**This round grades:** {', '.join(stage['grades'])} ({stage['format']})" + (f". {stage['prep']}" if stage.get("prep") else ""), ""]
    musts = section(posting, "requirement", "qualification", "what you", "you have", limit=5)
    if musts:
        out += ["**They need:**", *[f"- {m}" for m in musts], ""]
    pitch = section(prep, "pitch", limit=3)
    if pitch:
        out += ["**Your pitch:**", *[f"- {p}" for p in pitch], ""]
    hooks = section(brief, "hook", "why", "recent", limit=3)
    if hooks:
        out += ["**About them (from your brief):**", *[f"- {h}" for h in hooks], ""]
    chosen = stories_for(round_name, stories)
    if chosen:
        out += ["**Stories to have ready:**", *[f"- {s['title']}: {s.get('result', '')}" for s in chosen], ""]
    gaps = section(prep, "gap", limit=3)
    if gaps:
        out += ["**If they probe a gap:**", *[f"- {g}" for g in gaps], ""]
    iv_p = me / "applications" / key / "interviewers.md"
    iv = section(iv_p.read_text(), "connection", "link", "talk", "mention", limit=3) if iv_p.exists() else []
    if iv:
        out += ["**Your interviewers (public work):**", *[f"- {x}" for x in iv], ""]
    elif who and not iv_p.exists():
        missing.append(f"interviewer notes (/interviewers {key})")
    asks = section(prep, "questions to ask", "ask them", limit=4)
    if asks:
        out += ["**Ask them:**", *[f"- {q}" for q in asks], ""]
    out += ["**Logistics:** camera and audio checked; posting, CV sent and this page open; water; 10 minutes early.",
            "After: /debrief within a few hours, while it's fresh."]
    return "\n".join(out) + "\n", missing


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("key")
    ap.add_argument("--round", required=True)
    ap.add_argument("--when")
    ap.add_argument("--with", dest="who")
    ap.add_argument("--me", type=Path, default=me_dir())
    a = ap.parse_args(argv)
    if not (a.me / "applications" / a.key).exists():
        sys.exit(f"no application folder me/applications/{a.key}")
    md, missing = build(a.key, a.round, a.when, a.who, a.me)
    path = a.me / "applications" / a.key / f"dayof-{loops.slug(a.round)}.md"
    path.write_text(md)
    print(md)
    if missing:
        print("Missing (the packet is thinner without them): " + "; ".join(missing))
    print(f"Saved {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
