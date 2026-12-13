---
description: Job-switch planner for visa holders — what an offer does to your green card, H-1B clock and money, and the best date to resign
argument-hint: "[company]"
---

# /switch

Planning, not legal advice: say so once, and point to an immigration attorney before the user resigns.

1. Check the inputs: `me/immigration.yaml` (H-1B first start, PERM stage, any I-140 or NIW dates),
   `me/offers.yaml` → `current:` (notice weeks, upcoming vest and bonus dates with values, clawbacks) and
   each offer's `start_date`, `deadline` and `perm:` (`starts_after_months`, `premium_i140`). Ask for what's
   missing; never guess dates.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/switch.py [--offer "<company>"]`. It shows, per offer: H-1B transfer timing (LCA,
   receipt, start), whether your current PERM or I-140 survives the move, when a new PERM would be filed
   and approved, the six-year-limit deadlines (AC21 104(c) and 106(a)), what resigning on each date forfeits,
   a later resign date that keeps a vest or bonus (if the start can move), and what to get in writing.
3. Turn the risks into actions: questions for the recruiter (drafts), a start-date request, or a call
   with an attorney. If an NIW is in progress, `/niw` shows how close it is.
4. Never tell the user to resign; lay out the dates and trade-offs and let them decide.
