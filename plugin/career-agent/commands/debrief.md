---
description: Two-minute debrief after an interview round — what was asked, what went well, what to prepare next
argument-hint: "<company> <round>"
---

# /debrief

Works well in voice mode, right after the round. Follow `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/interviews.md` →
"Debrief after a real round".

1. Ask, one at a time: who interviewed (names, roles); the questions, as close to verbatim as they
   remember; where they felt strong; where they stumbled; anything said about next steps or timeline.
2. Write `me/applications/<key>/debrief-<round>.md` with those answers, plus:
   - a score per dimension of the round's rubric, from what they described (marked as self-reported);
   - the gaps to close before the next round, each with a specific prep action;
   - the questions they asked the company and what they learned (team, priorities, red flags).
3. Add every question to the bank: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/qbank.py add --company <company> --round <round> --q "<question>" --went well|ok|badly --key <key>`
   (skip anything they agreed to keep confidential). Then `qbank.py repeats` to see whether it came up before.
   Log it: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py log --type <round type> --score <n> --source "real: <company>" --company <company> --notes "<gaps>"`.
4. Tracker: Last contact today; Next action "Thank-you note" today, and the next round if known.
   Draft a thank-you for each interviewer (short; one specific thing they said, one line on why it
   matters to the user, thanks), as **Gmail drafts** for those whose email they have, otherwise as text
   to paste. Never send. Set Next action "Send thank-yous" for today if they're not sent yet.
5. Update the company prep pack for the next round with what this one revealed.
