---
description: One-page interview-day packet — the role, the round, your stories, questions to ask, logistics
argument-hint: "<application key> [round]"
---

# /dayof

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/packet.py <key> --round <round>` builds
   `me/applications/<key>/dayof-<round>.md` from the saved posting, `/interview` prep notes, company
   research (`me/research/<company>.md`), the loop map's stage, and the stories that fit the round.
   It lists what's missing.
2. Fill the gaps it reports: no research → run `/research <company>` (or a short version now); no prep
   notes → offer `/interview <key>`; fewer than 3 matching stories → pick from the bank or `/stories`.
3. Keep it to one page: who you're meeting and what the round grades; three things to land; the stories
   to use; two or three questions to ask; logistics (time zone, link, what to have open).
4. Send it to the user (or make it a doc if they want it on their phone). The night before, not during:
   never help during a live interview.
