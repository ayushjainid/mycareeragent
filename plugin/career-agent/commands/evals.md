---
description: Ranking quality check — score the fixed eval postings and compare with the expected bands, so instruction changes don't drift
argument-hint: ""
---

# /evals

1. Read `evals/rank/profile.md` (a synthetic candidate) and each posting in `evals/rank/postings/`.
   **Don't read `evals/rank/expected.yaml`.**
2. Score each posting for that candidate exactly as `/rank` would (evaluation.md), and write
   `{"<id>": score, …}` to a scratch file.
3. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/evals/rank_eval.py <file>` → which scores fall outside their bands. Report the misses and
   what in the instructions caused them. Under 80% in band fails.
4. Run after changing evaluation.md, /rank, or the gates. The deterministic half runs in CI.
