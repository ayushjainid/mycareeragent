---
description: Re-score after a profile change — put recent roles you skipped or scored low back in front of /rank with your new CV or preferences
argument-hint: "[--days 30]"
---

# /rescore

Run after `/setup` with a new resume, after editing `me/cv.yaml` or `me/preferences.yaml`, or after
approving new base CVs.

1. Optional: `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs recheck` so closed postings drop out.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/requeue.py [--days 30]` writes `me/state/candidates-requeue-<date>.json`:
   unapplied roles from the last 30 days that were candidates, ranked below 70, or skipped for fit.
3. `/rank` that file. Say what changed: roles that now clear the bar, and why (the new CV covers a
   requirement it didn't before).
