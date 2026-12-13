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
| | `/demo` | Try every command on a made-up person and saved job data, offline, before setting up |
| | `/sync` | Keep your private `me/` in its own private GitHub repo (with a scheduled job-board run), or back it up to Drive |
| Find | `/scout` | New postings from ~80 employer boards and freehire; filters, gates, near-duplicates folded, reposts flagged |
| | `/rank` | Score candidates (eligibility, language, logistics gates; four dimensions); shortlist to the tracker |
| | `/watch` | Your target companies' boards, checked often; alerts the day a matching role opens |
| | `/signals` | Their news feeds: funding, launches, new teams and offices, layoffs |
| | `/alerts` | Job-alert emails (LinkedIn, Indeed, Built In, Wellfound, ATS) turned into candidates, matched to the employer's own posting; nothing fetched from those sites |
| | `/recruiters` | Inbound recruiter messages: scam check, fit, sponsorship record, a reply draft |
| | `/research <company>` | "Why this company" brief with sources and talking points tied to your work |
| | `/hiring-manager` | The likely hiring manager from public sources, and a short note to send yourself |
| | `/coverage` | Which target companies' jobs can actually be read, and the fallback (their own job-alert emails) for the rest |
| | `/fastlane` | A watched company posts a matching role: ranked, CV tailored from a base, phone notification within the hour |
| | `/prospects` | Companies showing hiring signs with no open role yet, and a note to reach out before it's posted |
| | `/stability` | Layoffs, green-card follow-through and sponsorship depth: a stability score for visa holders |
| | `/agency` | Never get submitted twice: checks before an agency recruiter submits you anywhere |
| | `/rescore` | After a new resume or preferences, recent roles go back through /rank |
| | `/events`, `/pulse` | AI meetups and target-company events near you; postings and pay trends from your own history |
| Apply | `/apply <url or #>` | Evaluate, tailor CV + letter, independent review, render Word/PDF/LaTeX, ATS check, answer sheet |
| | `/ats <file>` | What an applicant-tracking system reads from a CV file |
| | `/fill <key>` | Fill the employer's form in Chrome from the answer sheet; stops before Submit |
| | `/referrals` | Contacts at target companies from your own exports; warmest first; short asks drafted |
| | `/asks` | Referral requests tracked: nudge once, then let go; which kind of ask works |
| | `/bases` | Approved base CVs per role family (forward deployed, solutions, applied AI) that /apply tailors from |
| | `/answers` | Reusable answers to free-text application questions (sensitive ones stay in the answer bank) |
| | `/profile` | LinkedIn headline, About and skills, and a GitHub README, for the searches recruiters run (you paste them) |
| | `/portfolio` | Case studies and a one-page portfolio site |
| Track | `/tracker` | Show or update the tracker; `sync` with the sheet; `init` to build it |
| | `/outcome <company> <what happened>` | Record a reply, interview, rejection or offer; set the next action |
| | `/inbox`, `/followup` | Match Gmail replies to applications; draft replies and follow-ups (drafts only) |
| | `/report`, `/digest` | Weekly numbers by source, country, fit and letter; the week as an email draft to yourself |
| | `/plan` | This week's plan from your pipeline, deadlines and goals, most urgent first; `--retro` compares last week's plan with what happened |
| | `/brief` | The daily phone brief: today's interviews, replies you owe, deadlines, top new roles |
| | `/replies` | Recruiter emails waiting on your reply, with drafts and a phone nudge after 12 hours |
| | `/recheck` | Whether roles you applied to or shortlisted are still open, closed or reposted |
| | `/dashboard` | One self-contained page: funnel, weekly activity, rates by source and fit, practice |
| | `/timing` | Line up processes so offers land in the same window: apply by, speed up, slow down, chase |
| | `/rejections` | Where you lose and why; whether fit scores predict outcomes; feeds `/rank` |
| Interview | `/interview <company>` | Prep pack: company, likely questions mapped to your stories, questions to ask |
| | `/schedule` | Three open slots from your calendar, drafted as a reply |
| | `/assessment`, `/practice` | Assessment prep; timed 4-level coding problems with tests |
| | `/mock <type>` | Scored mock rounds (coding, system design, FDE decomposition, scripted customer scenarios, behavioral) with a trend |
| | `/stories` | STAR story bank: seeded from your CV, coverage of what loops ask, fact checks |
| | `/loop <company>` | A company's interview stages and what each grades, with sources |
| | `/dayof <key>` | One-page interview-day packet |
| | `/interviewers` | Your interviewers' public talks, posts and papers, and one honest connection to your work |
| | `/pitch` | 30-second, 2-minute and 10-minute pitches, timed from a spoken run |
| | `/questions` | Every question you've been asked, by company and round; repeats and what to drill |
| | `/references` | Who agreed to be a reference, when they were briefed, a brief per role |
| | `/debrief` | After a round: what was asked, gaps, thank-you drafts |
| Decide | `/visa` | US H-1B clock, green-card portability, each employer's H-1B and PERM record |
| | `/offer` | Offers year by year with equity, against public H-1B wages; negotiation drafts |
| | `/negotiate` | Plan the ask from market data, then rehearse it with a recruiter role-play, scored |
| | `/switch` | For visa holders: what an offer does to your H-1B clock, green card and unvested pay; the best resign date |
| | `/niw` | EB-2 NIW evidence by prong, gaps, citations, and which job-search work also counts |
| | `/deadlines` | Offer deadlines in one place, with an honest extension request |
| Grow | `/gaps`, `/upskill` | Skill-gap heatmap across postings; a plan for the top three |
| | `/proof` | Scaffold a public proof project: an evaluated Claude tool-use copilot over a synthetic dataset |
| | `/footprint` | Posts and write-ups: ideas, drafts, a confidentiality and fact check; you publish |
| Share | `/contribute` | Send new job boards, country packs or signal rules upstream as a pull request |
| | `/evals` | Check that ranking still lands in the expected bands on fixed postings after instruction changes |

## What's in the repo

```
CLAUDE.md                     the agent's operating rules
.claude/commands/             one file per workflow above
.claude/skills/career-agent/  evaluation, writing, forms, safety, tracker, sources, countries, US visas, interviews,
                              negotiation, outreach
.claude/agents/               the independent application reviewer
me.example/                   templates /setup copies to me/
tools/scout/                  job readers, guard, gates, dedupe, watchlist, signals, referrals, gaps (TypeScript → one bundle)
tools/cv/                     CV and letter renderer (YAML → Word, LaTeX, PDF; per-country paper) and the ATS check
tools/tracker/                tracker schema, local record, Google Sheet builder
tools/visa/, tools/comp/      US visa timeline and employer evidence; offer comparison
tools/insights/               report, digest, mocks, weekly plan, dashboard, timing, triage, asks, stories,
                              loops, day-of packet, tailoring A/B, rejections, footprint
tools/portfolio/              one-page portfolio site
tools/practice/               4-level coding problems with tests; scripted customer scenarios
tools/proof/                  proof-project template (analytics copilot + MCP server + eval)
tools/sponsors/               builds data/sponsors from public government files
tools/registry/               validates data/companies.csv
tools/plugin/                 builds the Claude Code plugin in plugin/
data/companies.csv            curated employer job boards
data/sponsors/                sponsorship evidence: US H-1B, PERM and wages; UK, IE, CA registers
data/countries/               country packs: permits, posting phrases, CV norms (US, GB, IE, CA, IT)
data/signals.yaml             hiring-signal rules
data/scenarios/               scripted decomposition and customer-scenario mocks
data/questions/               behavioral questions tagged by competency
data/loops/                   sourced interview-loop maps (schema in its README)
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

`me/` is gitignored here, so give it a home of its own: `/sync` makes it a git repo pointed at a **private**
repo of yours (`templates/me-repo/` has its README and a GitHub Actions workflow that reads job boards on a
schedule and commits what it finds), or packs a backup for your Drive. Claude's cloud sessions may not be
allowed to reach job boards; the scheduled workflow, or allowing the board hosts in your claude.ai settings,
covers that.

## Contributing

Issues and PRs welcome, especially new employer boards, country packs and signal rules: `/contribute`
prepares them for you. See `CONTRIBUTING.md`.

## Credits

The evaluation gates, echo-trap rules, posting guard and drafter–reviewer flow build on
[ai-job-search](https://github.com/ai-job-search-dev/ai-job-search) by Mads Lorentzen (MIT). See
`THIRD_PARTY_NOTICES.md`.

## License

MIT. See `LICENSE`.
