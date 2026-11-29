---
description: Scaffold a public proof project — a working, evaluated AI tool in your target domain
argument-hint: "<name> [--domain retail_media]"
---

# /proof

A small, real project beats a line on a CV for applied-AI and forward-deployed roles. The template is
an analytics copilot: a generated dataset, safe read-only SQL tools, an MCP server, a Claude tool-use
agent and a 30-question eval with gold answers.

1. Agree the name, one-line pitch and where it lives. It's a separate public repo, **outside** this
   framework repo (and outside `me/`): suggest `~/code/<name>`.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/proof/new.py <name> --out <dir> --title "…" --one-liner "…" --check`. `--check`
   generates the data and runs the eval self-check (should be 30/30).
3. Walk the user through running it with their own API key (`ANTHROPIC_API_KEY` in their shell, never
   in chat or in the repo): `python evals/run.py` → `evals/report.md`.
4. Make it theirs: one improvement they choose and build (a new metric, a chart tool, a guard against
   wrong joins), a short write-up of what failed in the eval and what they changed. That write-up is
   the interview story, and a `/footprint` post.
5. Data is synthetic. Never put employer data, internal names or real customer numbers in it.
6. Add it to `me/portfolio.yaml` and `me/cv.yaml` projects only once it's public and the user confirms.
