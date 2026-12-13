---
description: Coverage map — which target companies' jobs the agent can actually read, and the fallback for each one it can't
argument-hint: "[--probe] [--all]"
---

# /coverage

1. `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs coverage` (add `--probe` to test every watchlist board now; `--all`
   for every company in the registry). It reads `me/state/board-status.json`, which every scout run
   updates, and writes `me/state/coverage.json`.
2. For each company: read · fragile (Workday, Eightfold, Oracle, Avature, custom sites that often
   rate-limit) · failing · no board · not checked yet, with the fallback.
3. The fallback for anything not readable is the company's **own job-alert emails**: tell the user which
   careers sites to sign up on (the company domain is listed), with alerts filtered to their roles and
   locations, and that `/alerts` will read them. Never work around a site that refuses automated reads.
4. If a board id looks wrong, check it with `scout board <vendor:board>` and fix `me/watchlist.yaml`;
   offer `/contribute` for fixes to the shared registry.
