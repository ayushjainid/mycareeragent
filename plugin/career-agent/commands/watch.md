---
description: Check your watchlist companies' job boards and alert on new matching roles the day they open
argument-hint: "[edit | --first]"
---

# /watch

## edit
`me/watchlist.yaml` (copy `${CLAUDE_PLUGIN_ROOT}/me.example/watchlist.yaml` the first time): role phrases, excludes,
countries, and companies with their `board` (`vendor:board`, see `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/sources.md`)
and optional news `feeds` for `/signals`. Find each company's board by following one of its job links to
the ATS; test it with `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs board <vendor:board>`. Keep the list short (10–30).

## check (default)
1. `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs watch`. The first run only learns what's already open (no alerts).
2. For each new alert: company, tier, title, location, link, posted date. Strong-looking ones (tier 1,
   title squarely on target): offer `/apply <link>` now, since applying in the first days matters.
3. Add every alert to the tracker as Shortlisted with Source "watchlist" and Next action
   "Decide: /apply?" today (tracker.md).
4. Report boards that failed (from `log`) in one line; don't retry them harder.

For a strong new role, `/fastlane` ranks it, tailors a CV from the nearest base and pushes a phone
notification. Boards that refuse or rate-limit: see `/coverage` for the fallback (the company's own
job-alert emails).

In a scheduled run with no new alerts, end quietly with one line. With alerts, send the summary
through SendUserMessage so it reaches the user's phone.
