---
description: Skill-gap heatmap across recent postings — what keeps coming up, in which role families, and whether your CV shows it
argument-hint: "[--days 30]"
---

# /gaps

1. `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs gaps [--days 30]`: reads recent candidates and application postings,
   extracts skills with the same dictionary as the requirement extractor, and compares them with
   `me/cv.yaml`. It prints a markdown heatmap (skills × role families) with gaps first.
2. Show the heatmap (draw it inline as a chart if the session can; otherwise the table). Then sort the
   top gaps into:
   - **wording gaps:** the user has the skill but the CV doesn't say so (check `me/profile.md`, ask).
     Offer to add it to `me/cv.yaml` with their confirmation and a line of evidence.
   - **real gaps:** worth closing. Hand the top three to `/upskill`.
   - **noise:** skills tied to one company's stack, or under 15% of postings.
3. If fewer than 20 postings went in, say the picture is thin.
