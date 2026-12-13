---
description: A one-page dashboard of your search — funnel, weekly activity, rates by source and fit, this week's plan, practice
argument-hint: "[publish]"
---

# /dashboard

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/dashboard.py` writes `me/state/dashboard.html`: a self-contained page
   (no scripts, no network, light and dark) with the funnel, applications per week, reply and interview
   rates by source and fit, this week's plan and mock scores.
2. Send the file to the user. If they want a link they can open anywhere, publish it as a private
   artifact (check the artifact types first; a Dashboard type gets `dashboard.py --json` as its data,
   otherwise publish the HTML page). It's private until they share it; it contains their pipeline, so
   say so before they share.
3. Rerun after `/tracker sync` to refresh; republish to the same artifact rather than making a new one.

A published copy stays private until the user shares it; it contains their pipeline. Republish to the same
artifact after each refresh (keep its address in `me/config.yaml` → `dashboard_url`).
