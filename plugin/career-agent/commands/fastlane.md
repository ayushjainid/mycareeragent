---
description: New-role fast lane — when a watched company posts a matching role, rank it, tailor a CV and push a phone notification within the hour
argument-hint: ""
---

# /fastlane

Usually run as a scheduled task a few times a day (after the GitHub Actions watch run).

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/common/mesync.py pull` (the Actions run commits new roles to the private me repo).
2. Read today's `me/state/alerts-<date>.json` (new watchlist roles from `scout watch`; run it if the
   session can reach the boards) and roles in the newest `candidates-*.json` at watchlist companies. Skip
   anything already ranked.
3. `/rank` them. For each that scores at or above the apply bar (calibration.json, else 75):
   - pick the nearest base CV (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/bases.py pick <posting.md> --title "<title>"`) and
     tailor it as `/apply` would, without submitting anything;
   - save it in `me/applications/<key>/`.
4. Send one phone notification (PushNotification) per run, not per role: "New at <Company>: <Title>
   (fit N). Tailored CV ready — /apply <key>". If push isn't available, send it with SendUserMessage.
5. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/common/mesync.py save -m "fast lane"`.
