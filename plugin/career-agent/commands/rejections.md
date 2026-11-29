---
description: Learn from rejections — where you lose, whether fit scores predict outcomes, and what to change
argument-hint: "log <key> … | review"
---

# /rejections

1. **Log** each rejection (`/outcome` does this): `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/rejections.py log <key>
   --stage application|no-response|recruiter|screen|interview|final [--round <mock type>]
   [--reason "…"] [--feedback "their words"]`. Use the email's words for feedback; don't embellish.
2. **Review** (every 5 rejections, or when asked): `rejections.py review`. It shows losses by stage,
   rejection rate by fit band (calibration), interview rounds that recur alongside your mock scores for
   them, and recurring words in reasons and feedback. It writes `me/state/calibration.json`, which
   `/rank` reads.
3. Turn findings into two or three concrete changes: raise the apply bar, fix the CV (`/ats`), shift time
   to `/mock <round>`, or ask for referrals before applying. Small samples are noisy: say so.
4. Be kind and direct. Rejections are mostly about fit and timing, not worth.
