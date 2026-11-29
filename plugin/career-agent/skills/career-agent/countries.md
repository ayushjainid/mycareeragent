# Country packs

`${CLAUDE_PLUGIN_ROOT}/data/countries/<CODE>.yaml` (US, GB, IE, CA, IT) holds what changes by country. Read the pack for the
posting's country before evaluating or writing:

| Key | Used for |
|---|---|
| `work_authorization.permits` | Gate 1 in evaluation.md: which permit the role would need, its pay minimum (`pay_minimum` with `since` and `source`), and the official link |
| `work_authorization.posting_phrases` | Phrases that mean "no sponsorship", "sponsorship available" or "clearance" in that country's postings; the gate quotes the posting line that matched |
| `cv` | Paper size, page length, photo and personal-details norms, the document's name, any footer (Italy's GDPR consent line) |
| `applications` | Cover-letter expectations, notice-period norm, pay transparency, how salary is quoted (Italy: RAL over 13 or 14 months) |
| `job_sources` | Government job boards for that country (listed for the user; not scraped) |

Rendering for a country: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py <cv.yaml> --out <path> --country IT --country-footer`
sets A4 and adds the pack's footer. Language: apply in the posting's language when the pack or the
posting says so, and only if the profile lists that language at the needed level.

Pay minimums move every year. When a check depends on one, compare `since` with today; if it's over a
year old, look up the current figure at the `official` link and say so.

## Adding a country

Copy the closest pack, fill every key from official sources (link them), and add the country's
sponsor data to `${CLAUDE_PLUGIN_ROOT}/data/sponsors/` if a public register exists. Open a PR with the sources in the
description; `/contribute` can do it.
