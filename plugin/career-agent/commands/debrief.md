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
3. Log it: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py log --type <round type> --score <n> --source "real: <company>" --company <company> --notes "<gaps>"`.
4. Tracker: Last contact today; Next action "Thank-you note" today, and the next round if known.
   Offer a thank-you **Gmail draft** to each interviewer whose email they have (short, one specific
   thing from the conversation).
5. Update the company prep pack for the next round with what this one revealed.
