#!/usr/bin/env python3
"""References manager: who has agreed to be a reference, when you last briefed them, and a short brief
for each role so they know what to emphasise.

    python tools/insights/references.py list
    python tools/insights/references.py add --name "Priya Shah" --relation "manager at Walmart (2023-2025)" --email … [--consented 2026-12-10] [--best-for delivery,ownership]
    python tools/insights/references.py due [--days 30]     late-stage applications whose references need a heads-up
    python tools/insights/references.py brief <ref id> <application key>   facts for a brief Claude writes up

me/network/references.yaml. Ask before listing anyone; a reference who hasn't said yes isn't a reference.
Giving out references is a sensitive form answer: the names you give come from me/answers.md (CLAUDE.md).
"""
from __future__ import annotations

import argparse
import re
import sys
from datetime import date, timedelta
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "tracker"))
from common.paths import me_dir  # noqa: E402
import tracker  # noqa: E402

LATE = {"Interviewing", "Offer"}


def _d(x):
    try:
        return date.fromisoformat(str(x)[:10]) if x else None
    except ValueError:
        return None


def load(me: Path) -> dict:
    p = me / "network" / "references.yaml"
    return (yaml.safe_load(p.read_text()) or {}) if p.exists() else {"references": []}


def save(me: Path, d: dict) -> None:
    p = me / "network" / "references.yaml"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(yaml.safe_dump(d, sort_keys=False, allow_unicode=True, width=110))


def due(me: Path, today: date, days: int = 30) -> list[dict]:
    refs = [r for r in load(me).get("references") or [] if r.get("consented")]
    late = [r for r in tracker.read(me / "state" / "applications.csv") if r["Status"] in LATE]
    out = []
    for app in late:
        for r in refs:
            briefed = {b.get("key") for b in r.get("briefs") or []}
            last = _d(r.get("last_briefed"))
            if app["Key"] not in briefed and (not last or (today - last).days > days or app["Status"] == "Offer"):
                out.append({"ref": r["id"], "name": r["name"], "key": app["Key"], "company": app["Company"], "role": app["Role"], "status": app["Status"]})
    if late and not refs:
        out.append({"ref": None, "name": None, "key": None, "company": None, "role": None, "status": "You have late-stage processes but no references who've agreed yet: ask two or three people now."})
    return out


def brief_facts(me: Path, ref_id: str, key: str) -> dict:
    d = load(me)
    r = next((x for x in d.get("references") or [] if x["id"] == ref_id), None)
    if not r:
        raise SystemExit(f"no reference {ref_id}")
    app = next((x for x in tracker.read(me / "state" / "applications.csv") if x["Key"] == key), None)
    posting = me / "applications" / key / "posting.md"
    reqs = []
    if posting.exists():
        txt = posting.read_text()
        reqs = [re.sub(r"^[-*•]\s*", "", l).strip() for l in txt.splitlines() if re.match(r"^\s*[-*•]\s+\S", l)][:8]
    stories = []
    sp = me / "stories.yaml"
    if sp.exists():
        best = set(r.get("best_for") or [])
        for s in (yaml.safe_load(sp.read_text()) or {}).get("stories") or []:
            if best & set(s.get("tags") or []) and s.get("confirmed"):
                stories.append({"id": s["id"], "title": s.get("title"), "result": s.get("result")})
    return {"reference": {"name": r["name"], "relation": r.get("relation")}, "company": app["Company"] if app else None, "role": app["Role"] if app else None,
            "what_they_look_for": reqs, "stories_this_person_saw": stories[:3],
            "ask": "Two or three specifics they can speak to, the likely timing of the call, and thanks."}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--today")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    ad = sub.add_parser("add"); ad.add_argument("--name", required=True); ad.add_argument("--relation", default=""); ad.add_argument("--email", default="")
    ad.add_argument("--consented", default=""); ad.add_argument("--best-for", default="")
    du = sub.add_parser("due"); du.add_argument("--days", type=int, default=30)
    br = sub.add_parser("brief"); br.add_argument("ref"); br.add_argument("key")
    mk = sub.add_parser("briefed"); mk.add_argument("ref"); mk.add_argument("key")
    a = ap.parse_args(argv)
    today = _d(a.today) or date.today()
    d = load(a.me)
    if a.cmd == "add":
        rid = re.sub(r"[^a-z0-9]+", "-", a.name.lower()).strip("-")
        d.setdefault("references", []).append({"id": rid, "name": a.name, "relation": a.relation, "email": a.email, "consented": a.consented or None,
                                               "best_for": [x.strip() for x in a.best_for.split(",") if x.strip()], "last_briefed": None, "briefs": []})
        save(a.me, d)
        print(rid + ("" if a.consented else "  (not yet agreed: ask them before listing them anywhere)"))
    elif a.cmd == "due":
        for x in due(a.me, today, a.days):
            print(f"{x['name']} → {x['company']} {x['role']} ({x['status']}): send a heads-up" if x["ref"] else x["status"])
    elif a.cmd == "brief":
        import json
        print(json.dumps(brief_facts(a.me, a.ref, a.key), indent=1))
    elif a.cmd == "briefed":
        r = next((x for x in d.get("references") or [] if x["id"] == a.ref), None)
        if not r:
            sys.exit(f"no reference {a.ref}")
        r["last_briefed"] = today.isoformat()
        r.setdefault("briefs", []).append({"key": a.key, "date": today.isoformat()})
        save(a.me, d)
        print("recorded")
    else:
        for r in d.get("references") or []:
            print(f"{r['id']:<20} {r['name']:<22} {'agreed ' + str(r['consented']) if r.get('consented') else 'NOT agreed yet':<20} last briefed {r.get('last_briefed') or 'never'}  {r.get('relation') or ''}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
