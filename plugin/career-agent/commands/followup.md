---
description: Find applications that need a nudge and draft the follow-ups as Gmail drafts
argument-hint: "[--days N]"
---

# /followup

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py due --days 0` and `tracker.py stale --days 10`.
2. For each, decide the action:
   - Applied, no contact for 7–10 days, a named recruiter or contact known → short follow-up.
   - Applied, no contact found → suggest finding the recruiter on the company's site (not LinkedIn
     automation) or waiting; no email to a generic inbox.
   - After an interview with no reply in 5 business days → polite check-in to the recruiter.
   - Two follow-ups already sent (see `log.md`) → propose Status No response.
3. Draft each follow-up in Gmail (reply in the original thread when there is one), per writing.md:
   3–5 sentences, the role and requisition id, one specific line, no pressure. Drafts only.
4. Update each row's Next action and date (next check in 7 days) after the user approves.
5. Summarise: drafts created (with Gmail links), rows moved to No response, nothing sent.
