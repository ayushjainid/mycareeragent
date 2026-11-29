---
description: Weekly job-search report — pipeline, reply and interview rates, what's working, next week's focus
argument-hint: "[--weeks N]"
---

# /report

1. Read `me/state/applications.csv` (or the sheet after `/tracker sync`), `me/state/seen.json`, and the
   scout logs from the period (default: last 7 days, plus all-time totals).
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/report.py [--weeks N]` computes them: applications sent, reply, screen and
   interview rates, median days to first reply, and the same rates by source, country, fit band and
   cover letter, plus shortlisted roles never applied to and follow-ups due. Never compute by eye.
3. Write the report in the reply (it's read once). Keep it short:
   - pipeline counts and the week's changes;
   - two or three findings with their numbers ("75+ fit roles got replies 3× as often as 60–74:
     4/9 vs 2/14");
   - what to change next week, concretely (narrow roles, add companies, apply sooner, follow up);
   - follow-ups due.
   Small numbers are noisy: say so when a rate rests on fewer than ten applications.
4. If the user wants to keep or share it, make it a doc.
