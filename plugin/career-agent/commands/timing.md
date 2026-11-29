---
description: Offer-timing planner — line up applications so offers land in the same window
argument-hint: "[window] | plan [--target <key>] [--by YYYY-MM-DD]"
---

# /timing

Offers that land together give you leverage and a real choice. This uses your own stage timings once
there are enough of them (`me/state/events.csv`, written by the tracker on every status change), and
sensible defaults before that.

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/timing.py window` → for each active process, its expected offer date and how
   sure that estimate is.
2. `timing.py plan [--target <key>] [--by <date>]` → actions per company: apply now, apply by, speed up
   (ask the recruiter to move faster), slow down (ask to schedule the next round later), chase (overdue),
   on track. With `--target`, the window is built around your top choice's expected offer.
3. Turn each action into a concrete step: a slow-down or speed-up email draft (honest: "I'm in later
   stages elsewhere and want to give you a fair look"), or a date to apply by. Drafts only.
4. Say plainly that these are estimates from few data points; companies vary a lot.
