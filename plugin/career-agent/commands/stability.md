---
description: Employer stability score — layoffs, green-card follow-through and sponsorship depth, for people on a work visa
argument-hint: "<company> | --watchlist"
---

# /stability

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/sponsors/stability.py "<Company>"` (or `--watchlist`). Signals, each with its evidence:
   layoff notices (shared WARN data and the user's own finds), PERM cases withdrawn or denied, H-1B and
   PERM depth, and funding stage from `/research`.
2. Look for recent layoffs with a web search ("<Company> layoffs 2026") and record each real one with its
   source: `stability.py "<Company>" --date YYYY-MM-DD --source https://… --people N`.
3. Explain why stability matters on an H-1B (60 days to find a new sponsor after a layoff; a PERM not at
   I-140 approval restarts), and give the questions it suggests asking the recruiter.
4. It's a prompt for questions, not a verdict; say what the data can't show (private companies' runway).
