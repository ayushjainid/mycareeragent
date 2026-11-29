# Tracker

Two copies, one schema (`${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py`):

- **Local record:** `me/state/applications.csv`. Always written first, by the CLI.
- **Google Sheet:** the user's tracker (`tracker.sheet_id` in `me/config.yaml`). Mirrors the local
  record. Tabs: Dashboard (counts and pipeline chart, all formulas), Applications (one row per
  application), Follow-ups (live view of next actions due within 7 days), Lists (status vocabulary).

## Statuses

Shortlisted → Drafting → Applied → Recruiter screen → Interviewing → Offer → Accepted, or Rejected,
Withdrawn, No response. Use exactly these strings; the sheet's dropdown, colours and dashboard depend
on them. Meanings are on the sheet's Lists tab.

## Keys

`Key` is the scout job key (`<company-slug>__<title-slug>`), the same key as `me/state/seen.json`
and the application folder name (`me/applications/<key>/`). One row per key.

## Writing a change

1. Local: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py upsert --key <key> --status Applied --next_action "…"
   --next_action_date 2026-12-05 …` (field flags are header names lowercased with underscores).
   Applying sets `Applied on` automatically.
2. Sheet (when `backend: google-sheets` and the Google Sheets connector is on):
   - `get_values` on `Applications!A:A` to find the key's row (row = index + 1). Not found → the next
     empty row.
   - `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py row <key>` gives the row as a JSON array in column order.
   - `update_values` on `Applications!A<row>:S<row>` with that array. Dates are `YYYY-MM-DD`; text that
     starts with `=`, `+`, `-` or `@` is already prefixed with `'` by the CLI.
   - Never write Dashboard, Follow-ups or Lists: they are formulas.
3. If the Sheets connector is off, say the sheet is behind and how many rows; `/tracker sync`
   catches it up later.

## Sync (`/tracker sync`)

Read `Applications!A:S` from the sheet and the local CSV. For each key:
- only local → write to the sheet;
- only in the sheet → the user added it by hand: import to local;
- both, different → the user's sheet edits win for Status, Next action, Next action date, Contact and
  Notes (they edit there); local wins for everything else. Show the user any Status conflict instead
  of picking silently.

## Next actions

Every open application has a Next action and a date:
- Applied → "Follow up if no reply", Applied on + 7 days (business-days judgement is fine)
- Recruiter screen / Interviewing → the next scheduled step, or "Send thank-you" the same day
- Offer → the decision deadline
`/followup` works from these dates.

## Creating the sheet (`/setup`, or `/tracker init` for an existing user)

1. Drive `create_file` with title "Job Search Tracker" and `contentMimeType`
   `application/vnd.google-apps.spreadsheet`.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/sheet_spec.py` → send `structure` with `update_spreadsheet`, each `values`
   entry with `update_formulas`, then `format` with `update_spreadsheet` (split into two calls if large).
3. Verify: `get_values` `Dashboard!B5:F16` shows the ten statuses with 0s and no `#` errors;
   `'Follow-ups'!A2` reads "Nothing due in the next 7 days".
4. Save `sheet_id` and `sheet_url` to `me/config.yaml`.

Without the Sheets connector: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py template out/tracker.xlsx` builds
the same layout as a file the user can upload to Drive (File → Import), then set `sheet_id`.
