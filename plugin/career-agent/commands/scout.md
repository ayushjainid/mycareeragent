---
description: Find new postings that match me/preferences.yaml, from employer job boards and freehire
argument-hint: "[--days N] [--limit N]"
---

# /scout

1. Make sure `me/preferences.yaml` exists (else offer `/setup`).
2. Run `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs run $ARGUMENTS`. It prints progress and writes
   `me/state/candidates-<date>.json`. A run reads ~80 boards plus freehire; expect one to five minutes.
3. Report in a few lines:
   - candidates kept, and what was dropped and why (the `dropped` counts: seen before, country, title,
     avoided company, remote, age, pay, gates, sponsorship, and near-duplicates folded into one);
   - reposts (`reposts` in the file): roles seen before that came back with a new posted date, or have
     been listed for 60+ days. A repost of something the user skipped can be a second chance; a role
     open for months may be stale or evergreen. One line each;
   - boards that refused or failed (from `log`), as one line; don't retry them;
   - the top ten by prescore as a short table: company, title, location, prescore, the `why` notes.
4. Offer `/rank` for the shortlist. In a scheduled run, go straight on to `/rank`.

The prescore is a cheap filter (title match, freshness, remote, pay, sponsor filings, preferred
companies), not a fit score. Don't present it as one.

If a source the user cares about is missing, see `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/sources.md` to add it.
