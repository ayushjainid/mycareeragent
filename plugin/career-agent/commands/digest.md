---
description: Weekly digest of your search — pipeline, follow-ups due, new strong fits, watchlist alerts, hiring signals — as a Gmail draft to yourself
argument-hint: "[--days 7]"
---

# /digest

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/digest.py [--days 7]` → `{subject, text, html}`. It reads the tracker, recent
   `/rank` results, watchlist alerts and signals; nothing is fetched.
2. With the Gmail connector: create a **draft** addressed to the user's own address (from `me/cv.yaml`
   basics or the Gmail profile) with that subject, the HTML body and the text as plain alternative.
   Don't send it; a draft to themselves lands in their Drafts folder, ready to read or send to self.
3. Without Gmail: show the text in the reply.
4. In a scheduled run, also send a one-line summary through SendUserMessage ("Weekly digest is in your
   Gmail drafts: 4 sent, 1 reply, 2 follow-ups due").
