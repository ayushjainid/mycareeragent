---
description: References manager — who has agreed to be a reference, when you last briefed them, and a short brief per role
argument-hint: "list | add | due | brief <ref> <key>"
---

# /references

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/references.py list`. Add someone only after they've agreed:
   `references.py add --name … --relation … --email … --consented YYYY-MM-DD --best-for delivery,ownership`.
2. `references.py due` → late-stage processes (interviewing, offer) whose references haven't been briefed.
3. `references.py brief <ref> <key>` gathers the facts (role, what the company looks for, stories this
   person saw); Claude writes a short, friendly heads-up for the user to send, then
   `references.py briefed <ref> <key>`.
4. What names to give on a form comes from `me/answers.md` (sensitive answers rule).
