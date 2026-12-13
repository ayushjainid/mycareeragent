---
description: US visa and green-card planning — your H-1B clock, what a job change keeps or restarts, and each employer's sponsorship record
argument-hint: "[timeline | employer <company> | compare <A> <B> …]"
---

# /visa

Read `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/visa-us.md` first. Planning, not legal advice: say so once, at the end.

## timeline (default)

1. If `me/immigration.yaml` is missing, copy `${CLAUDE_PLUGIN_ROOT}/me.example/immigration.yaml` and fill it with the user:
   ask for each date from their I-797 notices and their employer's immigration attorney. Never guess a
   date; leave unknowns blank and list them.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py timeline`. Present:
   - the six-year date and days left;
   - which extensions are available (1-year, 3-year) and why;
   - whether the I-140 is withdrawal-proof yet (and the date it becomes so);
   - "if you switch": what carries over and what restarts, and the PERM-filing deadline if one applies;
   - the risk level and the assumptions it made.
3. If the policy-watch section of visa-us.md bears on their case, search for its current status first.
4. End with the questions to ask recruiters (visa-us.md) and "confirm with an immigration attorney
   before resigning or signing".

## employer / compare

`python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py employer "<company>" [--title "<role>"]` or `compare A B C`. Explain:
H-1B filings (computer occupations), PERM cases and certified rate, median days to a PERM decision,
declared H-1B wages for the role family, and the verdict line. If the detail files aren't built yet,
say the numbers are the summary only and that the `refresh-us-data` workflow fills in PERM and wages.

Use this in `/rank` when sponsorship is a gate and in `/offer` when comparing employers.

**Which employers sponsor this kind of role?** `python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py title "<job title>" [--top 25]`
lists employers with certified H-1B filings for that title family, with the market wage percentiles and
similar titles to search for. Use it to add companies to `me/watchlist.yaml`.

**Changing jobs?** `/switch` shows what an offer does to the H-1B clock, the green card and unvested pay, and
the best resign date. **NIW?** `/niw` tracks the evidence. **Employer stability:** `/stability <company>`.
