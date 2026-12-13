---
description: Agency double-submission guard — check before an agency recruiter submits you anywhere, and record who may represent you where
argument-hint: "check <company> [role] | grant | list"
---

# /agency

1. Before agreeing to any agency submission: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/represent.py check --company "<Company>" --role "<Role>" --agency "<Agency>"`.
   It looks at the tracker (applied there in the last 6 months?) and existing grants (another agency already
   representing you there?) and returns ok / ask first / don't, with wording to send.
2. If the user agrees: `represent.py grant --agency … --recruiter … --company … --role … [--days 90]`, and
   ask the agency to confirm in writing which role they'll submit for and that they won't submit the user
   anywhere else without asking.
3. `/recruiters` runs the check automatically for agency messages.
