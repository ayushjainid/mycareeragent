# My Career Agent

A job-search agent that runs inside Claude. It finds postings that fit you, scores them honestly,
tailors your CV and cover letter (Word, PDF and LaTeX from one source), fills application forms for
you to review, keeps a Google Sheets tracker, reads replies in Gmail, drafts follow-ups, watches your
target companies, finds referrals in your own network, preps and scores interviews, and works out what
a job change means for your visa and your pay.

There's no server and no database. The framework is this repo: instructions for Claude
(`CLAUDE.md`, `.claude/`) plus a few deterministic tools (`tools/`). Your data stays in a `me/`
folder that never gets committed.

**You stay in charge:** you submit every application and send every email. Sensitive form answers
come only from your answer bank, never from a guess. The agent never automates LinkedIn.

## What a week looks like

```
Mon 8:40  (scheduled)  /scout → /rank         "6 new roles worth a look; 2 strong fits"
Mon 9:15  you          /referrals match        "you know 2 people at Databricks" (asks drafted)
Mon 9:30  you          /apply 1                evaluation, tailored CV + letter, reviewer pass, ATS check, files
Mon 9:50  you          /fill databricks__sa…    form filled in Chrome, stopped before Submit; you submit
Tue 13:10 (scheduled)  /watch                  "Anthropic just posted a Forward Deployed Engineer role in NYC"
Wed 19:00 you          /mock decomposition     scored 3/4; weakest: prioritisation
Thu 18:00 (scheduled)  /inbox → /followup      "1 screen request: /schedule drafted 3 times; 2 follow-ups drafted"
Fri 17:00 (scheduled)  /digest                 the week in one email draft to yourself
```

## Get started

Two ways to install. Both keep your data in a `me/` folder on your machine.

**As a Claude Code plugin** (quickest; updates with `/plugin update`):
```
/plugin marketplace add ayushjainid/mycareeragent
/plugin install career-agent@mycareeragent
```
Then open Claude Code in the folder where your job-search files should live and run
`/career-agent:setup`. Commands are namespaced (`/career-agent:apply`, …).

**As your own copy of the repo** (to customise the rules and commands):

1. **Get the code.** Click **Use this template** → create a **private** repo, then clone it. (Private
   matters: you may later want to commit your `me/` folder there. In the public framework repo, `me/`
   is gitignored.)
2. **Install the tools** (Node 20+, Python 3.10+):
   ```
   pip install -r requirements.txt
   cd tools/scout && npm ci && cd ../..
   ```
   For PDFs, install either a LaTeX distribution (TeX Live or MiKTeX: `xelatex`) or LibreOffice
   (`soffice`). Word and LaTeX output work without them.
3. **Open the folder in Claude Code** (terminal, desktop or web) and run **`/setup`**. It imports your
   CV, asks about ten questions, builds your answer bank, and creates your tracker sheet. About 20
   minutes.
4. **Connect what you want** (in Claude's connector settings): Google Drive + Google Sheets (tracker),
   Gmail (`/inbox`, `/followup`), Google Calendar (`/interview`), Claude in Chrome (`/fill`).

## Commands

| Stage | Command | What it does |
|---|---|---|
| Start | `/setup` | Onboarding: `me/` from your CV and an interview; answer bank; tracker; optional schedule |
| Find | `/scout` | New postings from ~80 employer boards and freehire; filters, gates, near-duplicates folded, reposts flagged |
| | `/rank` | Score candidates (eligibility, language, logistics gates; four dimensions); shortlist to the tracker |
| | `/watch` | Your target companies' boards, checked often; alerts the day a matching role opens |
| | `/signals` | Their news feeds: funding, launches, new teams and offices, layoffs |
| Apply | `/apply <url or #>` | Evaluate, tailor CV + letter, independent review, render Word/PDF/LaTeX, ATS check, answer sheet |
| | `/ats <file>` | What an applicant-tracking system reads from a CV file |
| | `/fill <key>` | Fill the employer's form in Chrome from the answer sheet; stops before Submit |
| | `/referrals` | Contacts at target companies from your own exports; warmest first; short asks drafted |
| | `/portfolio` | Case studies and a one-page portfolio site |
| Track | `/tracker` | Show or update the tracker; `sync` with the sheet; `init` to build it |
| | `/outcome <company> <what happened>` | Record a reply, interview, rejection or offer; set the next action |
| | `/inbox`, `/followup` | Match Gmail replies to applications; draft replies and follow-ups (drafts only) |
| | `/report`, `/digest` | Weekly numbers by source, country, fit and letter; the week as an email draft to yourself |
| Interview | `/interview <company>` | Prep pack: company, likely questions mapped to your stories, questions to ask |
| | `/schedule` | Three open slots from your calendar, drafted as a reply |
| | `/assessment`, `/practice` | Assessment prep; timed 4-level coding problems with tests |
| | `/mock <type>` | Scored mock rounds (coding, system design, FDE decomposition, customer, behavioral) with a trend |
| | `/debrief` | After a round: what was asked, gaps, thank-you drafts |
| Decide | `/visa` | US H-1B clock, green-card portability, each employer's H-1B and PERM record |
| | `/offer` | Offers year by year with equity, against public H-1B wages; negotiation drafts |
| Grow | `/gaps`, `/upskill` | Skill-gap heatmap across postings; a plan for the top three |
| Share | `/contribute` | Send new job boards, country packs or signal rules upstream as a pull request |

## What's in the repo

```
CLAUDE.md                     the agent's operating rules
.claude/commands/             one file per workflow above
.claude/skills/career-agent/  evaluation, writing, forms, safety, tracker, sources, countries, US visas, interviews
.claude/agents/               the independent application reviewer
me.example/                   templates /setup copies to me/
tools/scout/                  job readers, guard, gates, dedupe, watchlist, signals, referrals, gaps (TypeScript → one bundle)
tools/cv/                     CV and letter renderer (YAML → Word, LaTeX, PDF; per-country paper) and the ATS check
tools/tracker/                tracker schema, local record, Google Sheet builder
tools/visa/, tools/comp/      US visa timeline and employer evidence; offer comparison
tools/insights/               report, weekly digest, mock-interview history
tools/portfolio/              one-page portfolio site
tools/practice/               4-level coding problems with tests
tools/sponsors/               builds data/sponsors from public government files
tools/registry/               validates data/companies.csv
tools/plugin/                 builds the Claude Code plugin in plugin/
data/companies.csv            curated employer job boards
data/sponsors/                sponsorship evidence: US H-1B, PERM and wages; UK, IE, CA registers
data/countries/               country packs: permits, posting phrases, CV norms (US, GB, IE, CA, IT)
data/signals.yaml             hiring-signal rules
```

## Job sources

- **Employer boards** (Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee, Personio,
  Teamtailor, BambooHR, Breezy, Rippling, Workday, Oracle, Eightfold, Avature, sitemaps with
  schema.org JobPosting): `data/companies.csv` plus your own `me/companies.csv`.
- **[freehire.me](https://freehire.me)**: a public, agent-friendly index of tech postings across
  countries, including many listed on LinkedIn.

The readers identify themselves, honour robots.txt and Crawl-delay, and back off when a site says
no. They don't use proxies, disguise themselves or solve CAPTCHAs. See
`.claude/skills/career-agent/sources.md` to add companies.

## Your data

Everything about you is in `me/`: `cv.yaml`, `profile.md`, `answers.md`, `preferences.yaml`,
`writing-style.md`, `config.yaml`, and if you use them `watchlist.yaml`, `immigration.yaml`,
`offers.yaml`, `portfolio.yaml`, `network/` and `interviews/`; plus `state/` and one folder per
application with the exact posting, CV, letter and answers you sent. It's plain text you can read and edit. Delete the folder and nothing
about you remains in the framework.

## Contributing

Issues and PRs welcome, especially new employer boards, country packs and signal rules: `/contribute`
prepares them for you. See `CONTRIBUTING.md`.

## Credits

The evaluation gates, echo-trap rules, posting guard and drafter–reviewer flow build on
[ai-job-search](https://github.com/ai-job-search-dev/ai-job-search) by Mads Lorentzen (MIT). See
`THIRD_PARTY_NOTICES.md`.

## License

MIT. See `LICENSE`.
