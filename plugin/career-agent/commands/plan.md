---
description: This week's plan — deadlines, follow-ups, interviews, applications, referrals and prep, most urgent first
argument-hint: "[--today YYYY-MM-DD]"
---

# /plan

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/plan.py` reads the tracker and its events, referral asks, mocks, practice,
   the footprint pipeline and `goals` in `me/config.yaml` (defaults: 8 applications, 3 mocks,
   2 practice problems, 2 referral asks, 1 post a week).
2. Give the plan in the reply, as the tool orders it: overdue and this week's interviews and offers
   first, then follow-ups and timing actions, then applications (strongest shortlisted first) and
   referral asks, then prep. Each line says which command does it.
3. Add one sentence on last week against the goals, honest but brief.
4. If the user wants it on a calendar and Google Calendar is connected, offer to block time for
   applications and mocks (ask first; never move existing events).

## Retro

`python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/plan.py --retro` compares last week's saved plan with what happened (applications,
mocks, practice, referral asks, follow-ups) and suggests goal changes when the user is well over or under.
Run it at the start of each week, before the new plan; say what slipped in one line, without judgement,
and ask before changing `goals` in me/config.yaml.

The plan also pulls in offer deadlines (`/deadlines`), replies waiting (`/replies`), reference briefs
(`/references`) and events this week (`/events`).
