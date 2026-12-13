#!/usr/bin/env python3
"""Pitch drills: 30-second, 2-minute and 10-minute versions of your story and your best projects.

    python tools/practice/pitch.py list
    python tools/practice/pitch.py add --id intro-30s --length 30s --topic "Tell me about yourself" --file draft.md
    python tools/practice/pitch.py check <id>        length, opening, numbers checked against your CV
    python tools/practice/pitch.py time <id> --transcript run.txt   compare a spoken run (see delivery.py)

Pitches live in me/interviews/pitches.yaml. Every number in a pitch must be in me/cv.yaml or me/profile.md.
"""
from __future__ import annotations

import argparse
import re
import sys
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common.paths import me_dir  # noqa: E402

# Spoken at about 150 words a minute.
TARGETS = {"30s": (60, 90), "2min": (250, 330), "10min": (1200, 1600)}
NUM = re.compile(r"[$~]?\d[\d,.]*\s*(%|k|K|M|x|\+)?")


def load(me: Path) -> dict:
    p = me / "interviews" / "pitches.yaml"
    return (yaml.safe_load(p.read_text()) or {}) if p.exists() else {"pitches": []}


def save(me: Path, d: dict) -> None:
    p = me / "interviews" / "pitches.yaml"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(yaml.safe_dump(d, sort_keys=False, allow_unicode=True, width=110))


def facts(me: Path) -> str:
    return "".join(p.read_text() for p in (me / "cv.yaml", me / "profile.md") if p.exists()).replace(",", "")


def check(text: str, length: str, fact_text: str) -> list[str]:
    issues = []
    n = len(text.split())
    lo, hi = TARGETS[length]
    if n < lo:
        issues.append(f"{n} words is short for {length} ({lo}-{hi}): add one concrete example.")
    elif n > hi:
        issues.append(f"{n} words runs long for {length} ({lo}-{hi}): cut about {n - hi} words.")
    first = re.split(r"(?<=[.!?])\s", text.strip(), maxsplit=1)[0]
    if len(first.split()) > 30:
        issues.append("The opening sentence is long: lead with who you are and the one thing to remember.")
    for m in NUM.finditer(text):
        core = re.sub(r"[^\d.]", "", m.group(0))
        if len(core.replace(".", "")) >= 2 and core not in fact_text:
            issues.append(f"'{m.group(0).strip()}' isn't in your CV or profile: confirm it before you say it.")
    if length != "30s" and not re.search(r"\b(next|looking for|want to|excited|why (i|this))\b", text.lower()):
        issues.append("No forward-looking close: end with what you want next and why this role.")
    return issues


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    ad = sub.add_parser("add"); ad.add_argument("--id", required=True); ad.add_argument("--length", choices=list(TARGETS), required=True)
    ad.add_argument("--topic", required=True); ad.add_argument("--file", type=Path, required=True)
    ck = sub.add_parser("check"); ck.add_argument("id")
    tm = sub.add_parser("time"); tm.add_argument("id"); tm.add_argument("--transcript", type=Path, required=True); tm.add_argument("--minutes", type=float)
    a = ap.parse_args(argv)
    d = load(a.me)
    ps = d.setdefault("pitches", [])
    if a.cmd == "add":
        ps[:] = [p for p in ps if p["id"] != a.id]
        ps.append({"id": a.id, "length": a.length, "topic": a.topic, "text": a.file.read_text().strip(), "updated": date.today().isoformat(), "runs": []})
        save(a.me, d)
        issues = check(ps[-1]["text"], a.length, facts(a.me))
        print(f"saved {a.id}" + ("".join(f"\n- {i}" for i in issues)))
        return 0
    if a.cmd == "list":
        for p in ps:
            print(f"{p['id']:<20} {p['length']:<6} {len(p['text'].split()):>5} words  {p['topic']}  (runs: {len(p.get('runs') or [])})")
        for length in TARGETS:
            if not any(p["length"] == length for p in ps):
                print(f"missing: a {length} version")
        return 0
    p = next((x for x in ps if x["id"] == a.id), None)
    if not p:
        sys.exit(f"no pitch {a.id}")
    if a.cmd == "check":
        issues = check(p["text"], p["length"], facts(a.me))
        print("\n".join(f"- {i}" for i in issues) if issues else "Looks good. Now say it out loud and time it (pitch.py time).")
        return 1 if issues else 0
    import delivery
    r = delivery.analyse(delivery.parse(a.transcript.read_text(), None), a.minutes)
    secs = sum(x["seconds"] for x in r["answers"]) or round(r["words"] / (r["wpm"] or delivery.DEFAULT_WPM) * 60)
    target = {"30s": 30, "2min": 120, "10min": 600}[p["length"]]
    p.setdefault("runs", []).append({"date": date.today().isoformat(), "seconds": secs, "wpm": r["wpm"], "fillers_per_100": r["fillers_per_100"]})
    save(a.me, d)
    print(f"{secs}s against a {target}s target ({'+' if secs > target else ''}{secs - target}s) · {r['wpm'] or '?'} wpm · fillers {r['fillers_per_100']}/100")
    for f in r["fixes"]:
        print(f"- {f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
