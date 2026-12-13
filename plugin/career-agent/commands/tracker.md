---
description: Show or update the application tracker; init builds the Google Sheet, sync reconciles it
argument-hint: "[show | update <key> field=value … | sync | init]"
---

# /tracker

Rules and sheet layout: `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/tracker.md`.

- **show** (default): `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py list`, grouped by status, then
  `tracker.py due --days 3`. Link the sheet (`tracker.sheet_url`).
- **update `<key>` field=value …**: e.g. `/tracker update stripe__staff-engineer status="Recruiter screen"
  next_action="Call with Jane" next_action_date=2026-12-03`. Validate the status, upsert locally, write
  the row to the sheet, confirm in one line.
- **sync**: reconcile sheet and local record as tracker.md describes; report counts and any status
  conflicts for the user to settle.
- **init**: build the Google Sheet (tracker.md → Creating the sheet) for a user who chose CSV at setup
  or lost the sheet. If `sheet_id` is already set and the sheet opens, don't make a second one; ask.

When the Google Sheets connector isn't available, do the local update and say the sheet will catch up
on the next `/tracker sync`.

- **recheck**: `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs recheck` (`/recheck`) finds tracked postings that closed or
  were reposted.
- Every change to `me/` should end with `python3 ${CLAUDE_PLUGIN_ROOT}/tools/common/mesync.py save` when me/ has a private repo (`/sync`).
