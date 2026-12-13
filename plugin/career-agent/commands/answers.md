---
description: Reusable answers library — your best answers to the free-text questions applications keep asking, reused with edits
argument-hint: "find \"<question>\" | add | list"
---

# /answers

1. When a form asks a free-text question (`/fill`, `/apply`): `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/answers_lib.py find "<question>"`.
   Reuse the closest answer, edited for this company and role; record it with `answers_lib.py used <id> --key <key>`.
2. New good answer: save it with `answers_lib.py add --question "…" --file answer.md --tags …` after the user approves it.
3. **Sensitive questions** (work authorization, sponsorship, salary, notice, relocation, demographics,
   references…) are refused here: they come only from `me/answers.md`, word for word (CLAUDE.md rule 2).
4. Answers are built from cv.yaml, profile.md and stories.yaml; never add facts.
