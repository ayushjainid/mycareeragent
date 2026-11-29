---
description: Build and check your STAR story bank — coverage of the questions loops ask, seeds from your CV, and fact checks
argument-hint: "coverage | seed | check | add"
---

# /stories

The bank is `me/stories.yaml` (template: `${CLAUDE_PLUGIN_ROOT}/me.example/stories.yaml`). Behavioral prep, `/mock behavioral`,
`/interview` and `/dayof` all draw from it.

1. **Seed** (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/stories.py seeds`): lists CV bullets with numbers that would make
   good stories. Interview the user on each one, a few at a time: situation, what *they* did, the result,
   what they'd do differently. Write each as a story with `confirmed: false`, then read it back and
   set `confirmed: true` only when the user agrees with every word. Never add a number, name or outcome
   the user didn't give.
2. **Coverage** (`stories.py coverage`): maps stories to the competencies in
   `${CLAUDE_PLUGIN_ROOT}/data/questions/behavioral.yaml` and reports gaps (no story), thin spots (one), overused stories, and
   common questions with no story. Fill gaps first.
3. **Check** (`stories.py check`): flags missing STAR parts, unconfirmed stories, and numbers that
   aren't in `me/cv.yaml` or `me/profile.md`. Fix before an interview.
4. Keep each story speakable in about two minutes: tight situation, most of the time on actions, a
   measurable result, one line of reflection.
