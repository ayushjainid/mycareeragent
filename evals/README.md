# Evals

Fixed inputs with known right answers, so changes to the instructions or the tools don't quietly make
the agent worse.

- `rank/`: eight synthetic postings and a synthetic candidate (`profile.md`).
  - **Deterministic** (CI): gates and role tags must match `expected.yaml`
    (`tools/scout/test/evals.test.ts`).
  - **Judged** (`/evals`): Claude scores each posting for the candidate using the current
    `evaluation.md` and `/rank` instructions, without reading `expected.yaml`, then
    `python tools/evals/rank_eval.py scores.json` checks that at least 80% land in their expected band.
    Run it after changing anything under `.claude/skills/career-agent/evaluation.md` or `/rank`.

Add cases that capture a real mistake you saw: a posting, the gate and tags it should get, and a
score band with a one-line reason in the PR.
