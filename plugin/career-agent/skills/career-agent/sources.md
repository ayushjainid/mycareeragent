# Job sources

`node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs run` reads two kinds of source and merges them:

1. **Employer boards** in `${CLAUDE_PLUGIN_ROOT}/data/companies.csv` (curated, shipped with the repo) and `me/companies.csv`
   (the user's own additions). Vendors: `greenhouse`, `lever`, `ashby`, `smartrecruiters`, `workable`,
   `recruitee`, `personio`, `teamtailor`, `bamboohr`, `breezy`, `rippling`, `workday`, `oracle`
   (Oracle Recruiting Cloud), `eightfold`, `avature`, `amazon`, and `sitemap` (any careers site whose
   sitemap lists job pages with schema.org JobPosting data). Columns:
   `name,ats_vendor,ats_board,domain,ats_region,aliases`. Example: `Stripe,greenhouse,stripe,stripe.com,,`.
2. **freehire.me** public agent API: a broad index of postings (including many that also appear on
   LinkedIn), queried per country × role from `me/preferences.yaml`. Its robots.txt invites agents.

## Adding a company

Find the employer's careers page, follow an open job to its ATS, read the board id from the URL:

| URL looks like | vendor | board |
|---|---|---|
| `boards.greenhouse.io/<b>` or `job-boards.greenhouse.io/<b>` | greenhouse | `<b>` |
| `jobs.lever.co/<b>` | lever | `<b>` |
| `jobs.ashbyhq.com/<b>` | ashby | `<b>` |
| `jobs.smartrecruiters.com/<b>` | smartrecruiters | `<b>` |
| `apply.workable.com/<b>` | workable | `<b>` |
| `<tenant>.wd<N>.myworkdayjobs.com/<site>` | workday | `<tenant>.wd<N>.myworkdayjobs.com/<site>` |
| `<host>.oraclecloud.com/hcmUI/CandidateExperience/…/sites/<site>` | oracle | `<host>.oraclecloud.com\|<site>` |
| `<company>.eightfold.ai/careers` | eightfold | `<host>\|<company domain>` |
| a careers site whose sitemap lists jobs | sitemap | the sitemap URL |

Test with `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs board <vendor>:<board>`, then add the line to
`me/companies.csv` and check it with `python3 ${CLAUDE_PLUGIN_ROOT}/tools/registry/validate.py --file me/companies.csv`.
If it's useful to everyone, `/contribute` probes it and opens a pull request to `${CLAUDE_PLUGIN_ROOT}/data/companies.csv`.

## When a source refuses

Workday and some custom career sites rate-limit automated readers, often by network. The reader backs
off and reports it; it does not retry harder. Fall back to freehire (which often carries the same
posting) or to the user opening the page.

## Etiquette

One request at a time per host, Crawl-delay honoured, pages cached in the run. Daily runs fetch only
postings from the last `sources.days` days.

## Coverage and fallbacks

`scout coverage` shows which target companies the readers can actually read. Workday, Eightfold, Oracle,
Avature and custom careers sites often rate-limit or refuse automated reads; the fallback is the company's
**own job-alert emails** (sign up on its careers site), read by `/alerts`. Never work around a refusal.
Claude's cloud sessions may not be allowed to reach job boards at all; the private me repo's GitHub
Actions workflow (`templates/me-repo/`) runs the readers on a schedule instead.

