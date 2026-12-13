#!/usr/bin/env python3
"""Delivery feedback for spoken answers (voice mocks, pitch run-throughs): pace, filler words, hedging,
length, "I" vs "we", and how fast you get to a result.

    python tools/practice/delivery.py transcript.txt [--speaker Me] [--minutes 14] [--json]

The transcript can be plain text (all yours), or lines labelled "Me:" / "Interviewer:" (any labels; pick
yours with --speaker). Timestamps like [03:15] or (3:15) at line starts are used for pace when present;
otherwise give --minutes for the whole of your speaking time, or it assumes 150 words a minute.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

FILLERS = ["um", "uh", "erm", "ah", "you know", "i mean", "basically", "actually", "kind of", "sort of", "like i said", "so yeah", "right so", "literally"]
HEDGES = ["i think", "i guess", "maybe", "probably", "i feel like", "kind of", "sort of", "i'm not sure", "hopefully", "somewhat"]
RESULT = re.compile(r"\b\d[\d,.]*\s*(%|percent|x|k|m|million|hours?|users?|days?|weeks?)?|\b(reduced|increased|saved|cut|grew|shipped|launched|improved|doubled|halved)\b", re.I)
TS = re.compile(r"^\s*[\[(]?(\d{1,2}):(\d{2})(?::(\d{2}))?[\])]?\s*")
LABEL = re.compile(r"^\s*([A-Za-z][\w .'-]{0,30}):\s*")
DEFAULT_WPM = 150


def parse(text: str, speaker: str | None) -> list[dict]:
    """Turns: [{who, text, t}] with t in seconds when a timestamp is present."""
    turns: list[dict] = []
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        t = None
        m = TS.match(line)
        if m:
            h, mi, s = (int(m.group(1)), int(m.group(2)), int(m.group(3))) if m.group(3) else (0, int(m.group(1)), int(m.group(2)))
            t = h * 3600 + mi * 60 + s
            line = line[m.end():]
        lm = LABEL.match(line)
        who = lm.group(1).strip() if lm else None
        if lm:
            line = line[lm.end():]
        if who is None and turns:
            turns[-1]["text"] += " " + line
            continue
        turns.append({"who": who or "me", "text": line, "t": t})
    if speaker:
        mine = [t for t in turns if t["who"].lower() == speaker.lower()]
    else:
        labels = {t["who"] for t in turns}
        mine = turns if labels == {"me"} else [t for t in turns if t["who"].lower() in ("me", "you", "candidate", "i")]
    # Duration of each of my turns from the next turn's timestamp, when there are timestamps.
    for i, t in enumerate(turns):
        nxt = next((x["t"] for x in turns[i + 1:] if x["t"] is not None), None)
        t["secs"] = (nxt - t["t"]) if (t["t"] is not None and nxt is not None and nxt > t["t"]) else None
    return mine


def count(text: str, phrases: list[str]) -> dict[str, int]:
    low = f" {re.sub(r'[^a-z0-9 ]+', ' ', text.lower())} "
    out = {}
    for p in phrases:
        n = low.count(f" {p} ")
        if n:
            out[p] = n
    return out


def analyse(turns: list[dict], minutes: float | None = None) -> dict:
    words_total = sum(len(t["text"].split()) for t in turns)
    timed = [t for t in turns if t.get("secs")]
    if timed and sum(len(t["text"].split()) for t in timed) >= 50:
        wpm = round(sum(len(t["text"].split()) for t in timed) / (sum(t["secs"] for t in timed) / 60))
    elif minutes:
        wpm = round(words_total / minutes)
    else:
        wpm = None
    answers = []
    for t in turns:
        w = t["text"].split()
        n = len(w)
        if n < 15:
            continue
        secs = t.get("secs") or (n / (wpm or DEFAULT_WPM) * 60)
        m = RESULT.search(t["text"])
        first_result = None if not m else round(len(t["text"][:m.start()].split()) / max(1, n), 2)
        low = t["text"].lower()
        i_n = len(re.findall(r"\bi\b|\bi'(m|ve|d)\b|\bmy\b", low))
        we_n = len(re.findall(r"\bwe\b|\bour\b|\bus\b", low))
        answers.append({"start": " ".join(w[:10]) + ("…" if n > 10 else ""), "words": n, "seconds": round(secs), "fillers": sum(count(t["text"], FILLERS).values()),
                        "hedges": sum(count(t["text"], HEDGES).values()), "first_result_at": first_result, "i": i_n, "we": we_n})
    allt = " ".join(t["text"] for t in turns)
    fillers, hedges = count(allt, FILLERS), count(allt, HEDGES)
    per100 = round(100 * sum(fillers.values()) / max(1, words_total), 1)
    fixes = []
    if wpm and wpm > 175:
        fixes.append(f"Slow down: {wpm} words a minute (aim for 130-160). Pause after each point.")
    if wpm and wpm < 115:
        fixes.append(f"Pick up the pace a little: {wpm} words a minute (aim for 130-160).")
    if per100 >= 3:
        top = ", ".join(f'"{k}" ×{v}' for k, v in sorted(fillers.items(), key=lambda kv: -kv[1])[:3])
        fixes.append(f"Filler words: {per100} per 100 words ({top}). Replace them with a short pause.")
    long_ = [a for a in answers if a["seconds"] > 180]
    if long_:
        fixes.append(f"{len(long_)} answer(s) ran over 3 minutes: lead with the headline, then offer detail.")
    late = [a for a in answers if a["first_result_at"] is None or a["first_result_at"] > 0.7]
    if answers and len(late) / len(answers) >= 0.5:
        fixes.append("Results come late or not at all: say the outcome (with its number) in the first third.")
    we_heavy = [a for a in answers if a["we"] > 2 * max(1, a["i"])]
    if we_heavy:
        fixes.append(f"{len(we_heavy)} answer(s) say \"we\" far more than \"I\": make your own part clear.")
    if sum(hedges.values()) / max(1, len(answers)) >= 2:
        fixes.append("Lots of hedging (\"I think\", \"maybe\"): state what you did and what happened plainly.")
    return {"words": words_total, "wpm": wpm, "fillers_per_100": per100, "fillers": fillers, "hedges": hedges, "answers": answers,
            "fixes": fixes or ["Clean delivery. Next: tighten the longest answer by a third."]}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("transcript", type=Path)
    ap.add_argument("--speaker")
    ap.add_argument("--minutes", type=float)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    r = analyse(parse(a.transcript.read_text(encoding="utf-8"), a.speaker), a.minutes)
    if a.json:
        print(json.dumps(r, indent=1))
        return 0
    print(f"{r['words']} words · {r['wpm'] or '?'} wpm · {r['fillers_per_100']} fillers per 100 words · {len(r['answers'])} answers")
    for x in r["answers"]:
        print(f"  {x['seconds']:>4}s {x['words']:>4}w  fillers {x['fillers']}  result at {x['first_result_at'] if x['first_result_at'] is not None else '—'}  I/we {x['i']}/{x['we']}  {x['start']}")
    for f in r["fixes"]:
        print(f"- {f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
