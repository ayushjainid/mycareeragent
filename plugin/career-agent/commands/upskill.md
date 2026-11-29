---
description: Find the skills that keep costing you points across postings and make a focused learning plan
argument-hint: "[--days 30]"
---

# /upskill

1. Collect evidence from the last N days: `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs gaps --days N` (the skill
   heatmap across postings), evaluations in `me/applications/*/`, `/rank` notes in `me/state/seen.json`
   (status ranked or skip, with notes), rejection notes in the tracker, and the weakest dimensions in
   `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py trend`.
2. Count recurring gaps: required skills the user lacks, missing experience types (scale, domain,
   leadership), and certifications that show up as required. Separate **real gaps** from **wording
   gaps** (the user has it but `me/cv.yaml` doesn't say so; fix those now with the user's confirmation).
3. Rank real gaps by how often they appear in roles scoring 60+ and how fast they can be closed.
4. Write `me/upskill.md`: the top three gaps, each with why it matters (count of postings), a 2–6 week
   plan using free or official resources (vendor docs, official courses), a small proof-of-skill project
   the user could publish, and how it will show up on the CV once done.
5. Never add a skill to `me/cv.yaml` until the user says they've done it.
