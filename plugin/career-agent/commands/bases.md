---
description: Base CVs per role family — approved starting points (forward deployed, solutions, applied AI) that /apply tailors from
argument-hint: "list | init <family> | build <family> | check | approve <family>"
---

# /bases

1. Agree the families with the user (from `${CLAUDE_PLUGIN_ROOT}/data/title_families.json`: forward-deployed, solutions, ml-ai,
   software…). For each: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/bases.py init <family> --headline "…" --skills "Group1,Group2" --lead "phrase,phrase" --keywords "…"`.
   `--lead` phrases pick which CV bullets go first.
2. `bases.py build <family>` writes `me/cv-bases/<family>.cv.yaml` (selection and order only), then render
   it (`${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py`) and read it with the user. Fix the recipe until every line is right.
3. `bases.py check` flags numbers not in cv.yaml and unapproved bases. When the user is happy:
   `bases.py approve <family>`.
4. `/apply` starts from `bases.py pick <posting> --title …`. Rebuild bases after any change to cv.yaml.
