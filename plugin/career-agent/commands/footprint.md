---
description: Public footprint — plan, draft and fact-check posts and write-ups about your work (you publish)
argument-hint: "status | idea <title> | draft <id> | check <file> | published <id> <url>"
---

# /footprint

The pipeline is `me/footprint.yaml` (template `${CLAUDE_PLUGIN_ROOT}/me.example/footprint.yaml`); drafts are
`me/footprint/<id>.md`. The tool is `${CLAUDE_PLUGIN_ROOT}/tools/insights/footprint.py`.

1. **Ideas**: from proof projects, portfolio case studies, story bank and things the user has shipped.
   `footprint.py add --title "…" --kind post|article|talk|repo|thread [--from <source>]`.
2. **Draft** in the user's voice (`me/writing-style.md`): a specific problem, what they tried, what
   worked with a number they've confirmed, one lesson. Short. No hype words.
3. **Check** before it leaves: `footprint.py check me/footprint/<id>.md` flags internal or confidential
   wording, business figures, customer names, internal links and numbers not in the CV or profile. Add
   the employer's internal project names to `internal_terms` in footprint.yaml so they're caught.
   Remind the user of their employer's social-media policy once.
4. **The user publishes.** Never post. When they share the URL: `footprint.py publish <id> --url …`.
5. `footprint.py status` shows the pipeline and cadence (default one a week); `/plan` includes it.

Published items can double as NIW evidence (public adoption, media): `/niw` suggests them.
