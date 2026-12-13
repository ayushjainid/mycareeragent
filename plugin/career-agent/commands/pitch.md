---
description: Pitch drills — 30-second, 2-minute and 10-minute versions of your story and best projects, timed and checked
argument-hint: "list | draft <topic> <30s|2min|10min> | check <id> | time <id>"
---

# /pitch

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/pitch.py list` shows what exists and which lengths are missing.
2. **Draft** with the user from cv.yaml, stories.yaml and the target role: open with who they are and the
   one thing to remember, one story with a number, close with what they want next. Save it:
   `pitch.py add --id intro-2min --length 2min --topic "Tell me about yourself" --file draft.md`.
3. `pitch.py check <id>`: length against the target (about 150 words a minute), a short opening,
   a forward-looking close, and every number checked against the CV.
4. **Say it out loud.** In voice mode, or with any recording transcript: `pitch.py time <id> --transcript run.txt`
   → seconds against target, pace, filler words, fixes. Repeat until it lands within ±10%.
