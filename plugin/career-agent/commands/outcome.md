---
description: Record what happened with an application (reply, interview, rejection, offer) and set the next action
argument-hint: "<company or key> <what happened>"
---

# /outcome

1. Find the application: match `$ARGUMENTS` against tracker keys, companies and roles. More than one
   match → ask which.
2. Map what happened to a status (tracker.md):
   - "recruiter reached out / screen booked" → Recruiter screen
   - "interview / onsite / technical round" → Interviewing
   - "offer" → Offer · "accepted" → Accepted
   - "rejected / not moving forward" → Rejected
   - "I withdrew" → Withdrawn · "no reply after two follow-ups" → No response
3. Update Last contact (today unless the user gives a date), Next action and its date:
   - Recruiter screen / Interviewing → the scheduled step and its date; offer `/interview <key>` prep.
   - Offer → "Decide" with the deadline; offer a comparison against `pay` targets and other open offers.
   - Rejected → no next action. If the email gave a reason, put it in Notes.
4. Write locally, then to the sheet. Add a dated line to `me/applications/<key>/log.md`.
   Use `python3 ${CLAUDE_PLUGIN_ROOT}/tools/tracker/tracker.py upsert --key <key> --status "<status>" [--on YYYY-MM-DD]`: every status
   change goes to `me/state/events.csv`, which `/timing`, `/plan` and `/dashboard` use, so date it to
   when it happened.
5. Learn from it: after a rejection, log it:
   `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/rejections.py log <key> --stage <stage reached> [--round <mock type>] --reason "<one line>" --feedback "<their words, if any>"`,
   and note in `log.md` whether the fit score was too generous. Every five rejections, run
   `/rejections review`. After an offer, offer `/timing` (to line up the others) and `/negotiate`.
