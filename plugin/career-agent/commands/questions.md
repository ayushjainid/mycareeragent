---
description: Your question bank — every interview question you've been asked, by company and round; repeats and what to drill next
argument-hint: "add | repeats | drill | list"
---

# /questions

- `/debrief` adds each question: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/qbank.py add --company … --round … --q "…" --went well|ok|badly --key <key>`.
- `qbank.py repeats` → questions (and close variants) asked at two or more companies.
- `qbank.py drill` → what to practise next: repeated questions that went badly first. Run them in `/mock`
  (behavioural ones against `/stories`).
- Only the user's own interviews, and nothing they agreed to keep confidential.
