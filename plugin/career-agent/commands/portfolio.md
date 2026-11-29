---
description: Write case studies of your work and build a one-page portfolio site from your CV
argument-hint: "[add <project> | build | case <role>]"
---

# /portfolio

Facts only from `me/profile.md` and `me/cv.yaml` (writing.md, rule 3). Case studies live in
`me/portfolio.yaml` (copy `${CLAUDE_PLUGIN_ROOT}/me.example/portfolio.yaml` the first time).

## add <project>
Interview the user in five questions: the problem and who had it, what they did (and what others did),
the result with a number they can stand behind, the stack, and a link (repo, demo, write-up). Write the
entry with `use_for` set to the role families it supports. Any new fact goes to `me/profile.md` too.

## build (default)
`python3 ${CLAUDE_PLUGIN_ROOT}/tools/portfolio/build_site.py` → `out/site/index.html`. Look at it (render or screenshot),
fix what reads badly, then hand it over. To publish: GitHub Pages (push `out/site` to a `gh-pages`
branch or a `<user>.github.io` repo), Cloudflare Pages or Netlify by drag-and-drop. If the user wants
a shareable link without hosting, offer to publish it as an artifact page.

## case <role>
For `/apply`: pick the case study whose `use_for` matches the role and write one 60–90 word paragraph
(problem, action, result, link) in the user's voice for the cover letter or a "link to your work" field.
