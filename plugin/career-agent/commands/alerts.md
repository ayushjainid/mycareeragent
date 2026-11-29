---
description: Turn job-alert emails (LinkedIn, Indeed, Built In, Wellfound, employer ATS) into candidates, without visiting those sites
argument-hint: "[file or folder of saved alert emails] | gmail [days]"
---

# /alerts

Alert emails are the legal way to see what LinkedIn, Indeed and the rest list: they're already in the
user's inbox, and nothing here fetches those sites.

1. Get the emails:
   - **Gmail connected**: search the last 7 days (or `$ARGUMENTS` days) for alert senders
     (`from:(jobalerts-noreply@linkedin.com OR alert@indeed.com OR builtin.com OR wellfound.com OR
     greenhouse.io OR lever.co OR ashbyhq.com)`), read each message, and save its body to
     `me/state/alerts/<date>-<n>.html` (or `.txt`). Read-only: never label, archive or reply.
   - **Files**: the user can save alert emails (`.eml`, `.html`, `.txt`) to a folder and pass its path.
2. `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs alerts <files or folder>`. It parses each email into title, company,
   location and source, drops jobs already seen, and resolves each to the employer's own posting
   through the open job index where it can. Output: `me/state/alert-candidates-<date>.json`.
3. Resolved jobs go through `/rank` like any scouted job. Unresolved LinkedIn/Indeed jobs stay as
   "seen in an alert": show title and company, and say the user can open them from the email. Never
   fetch linkedin.com or indeed.com links.
4. Report: emails read, jobs found, new, resolved to the employer, and the top few after ranking.
