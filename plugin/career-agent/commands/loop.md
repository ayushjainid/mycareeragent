---
description: Look up or record a company's interview loop — stages, what each grades, and how to prep
argument-hint: "<company> [role family] | add <company>"
---

# /loop

Loop maps live in `${CLAUDE_PLUGIN_ROOT}/data/loops/<company>.yaml` (shared, sourced) and `me/research/loops/<company>.yaml`
(yours; it takes precedence). Schema and rules: `${CLAUDE_PLUGIN_ROOT}/data/loops/README.md`.

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/loops.py show "<company>" [--role …]`. If there's a map, give the
   stages in order with what each grades and how to prep, plus its `as_of` and `confidence`.
2. No map, or an old one (`as_of` more than a year back): research it. Use the company's own careers and
   engineering pages first (`confidence: official`), then recent public candidate reports
   (`reported`). Every stage needs a source URL. Never fill a stage from guesswork; mark unknowns as
   unknown. Write it to `me/research/loops/<company>.yaml` and validate with `loops.py validate`.
3. If the map is built from public sources and the user is happy to share it, offer `/contribute` to
   add it to `${CLAUDE_PLUGIN_ROOT}/data/loops/` (no personal details, no NDA content from their own interviews).
4. Connect it to prep: which `/mock` types and scenarios match each stage, and which stories fit.
