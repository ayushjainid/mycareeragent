---
description: Share job boards you've added (or a country pack, or a signals rule) with everyone, as a pull request to the framework repo
argument-hint: "[boards | country <CODE> | signals]"
---

# /contribute

Only public facts go upstream: company names, their public job-board ids, official sources. Never
anything from `me/` beyond that.

## boards (default)
1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/registry/validate.py contribute` lists rows in `me/companies.csv` that the shared
   `${CLAUDE_PLUGIN_ROOT}/data/companies.csv` lacks, already format-checked.
2. Probe each: `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs board <vendor>:<board>`. Keep only boards that return
   jobs and whose company name matches the board's own pages.
3. Show the user the rows and ask before anything leaves the machine.
4. With their go-ahead: append the rows to `${CLAUDE_PLUGIN_ROOT}/data/companies.csv`, run
   `python3 ${CLAUDE_PLUGIN_ROOT}/tools/registry/validate.py`, and open a pull request against the upstream repo
   (`gh pr create` from a fork branch, or give them the CSV lines and the link to edit the file on
   GitHub if `gh` isn't set up). PR description: what was added, how each was verified.

## country <CODE>
Follow `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/countries.md` → "Adding a country": every value with an official
source link. Same review-then-PR flow.

## signals
Improvements to `${CLAUDE_PLUGIN_ROOT}/data/signals.yaml` from the user's tuned `me/signals.yaml`: propose only phrases that
generalise beyond one company.
