# Contributing

The most useful contributions are shared data that makes the agent better for everyone:

| What | Where | Checked by |
|---|---|---|
| Employer job boards | `data/companies.csv` | `python tools/registry/validate.py`, plus a live probe (`node tools/scout/dist/scout.mjs board vendor:board`) |
| Country packs | `data/countries/<CODE>.yaml` | `tests/test_features.py::test_country_packs`; every figure needs an official source and a `since` date |
| Hiring-signal rules | `data/signals.yaml` | phrases must generalise beyond one company |
| Practice problems | `tools/practice/problems/<name>/` | README with four levels, tests marked `level1`–`level4`, and a `_reference/solution.py` they pass (`practice.py verify`) |
| Mock scenarios | `data/scenarios/<id>.yaml` | `python tools/practice/scenarios.py validate`; hidden facts each with a `reveal_when`, a rubric from interviews.md |
| Behavioral questions | `data/questions/behavioral.yaml` | tags must be listed competencies; the interviewer's words, no company NDA content |
| Interview-loop maps | `data/loops/<company>.yaml` | `python tools/insights/loops.py validate`; every map needs https sources, an `as_of` date and a confidence; nothing from your own NDA'd interviews |
| Ranking eval cases | `evals/rank/` | a posting, expected gate and tags (checked in CI), and a score band with a one-line reason |
| Company aliases | `data/sponsors/aliases.csv` | the legal name as it appears in the government data, so sponsor lookups don't mix companies |
| Layoff notices | `data/stability/warn.csv` | from an official state WARN source, with its link |
| Readers for more job systems | `tools/scout/src/ats/` | unit tests with recorded fixtures; must honour robots.txt and back off on 429/403 |

Inside the agent, `/contribute` does the boards, country and signals flows for you and opens the PR
after you've reviewed it.

## Ground rules

- Public facts only. Nothing from anyone's `me/` folder goes into a PR.
- No scraping that a site's robots.txt or terms forbid, no LinkedIn automation, and no workarounds for
  sites that refuse automated access (proxies, disguised traffic, CAPTCHA solving).
- Visa and pay figures change: give the official source and the date, and prefer a link over a number
  when the number moves often.

## Before opening a PR

```
cd tools/scout && npm ci && npm run typecheck && npm test && npm run build && cd ../..
pip install -r requirements.txt pytest pandas
python -m pytest -q tests
python tools/registry/validate.py
python tools/plugin/build.py          # regenerates plugin/career-agent; commit it with your change
```

CI runs the same checks, and fails if `tools/scout/dist/scout.mjs` or `plugin/` is out of date.
Bump `VERSION` when a change affects plugin users.
