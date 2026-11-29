# My Career Agent

A job-search agent that runs inside Claude. It finds postings that fit you, scores them honestly,
tailors your CV and cover letter (Word, PDF and LaTeX from one source), fills application forms for
you to review, keeps a Google Sheets tracker, reads replies in Gmail, and drafts follow-ups.

There's no server and no database. The framework is this repo: instructions for Claude
(`CLAUDE.md`, `.claude/`) plus a few deterministic tools (`tools/`). Your data stays in a `me/`
folder that never gets committed.

**You stay in charge:** you submit every application and send every email. Sensitive form answers
come only from your answer bank, never from a guess. The agent never automates LinkedIn.

## What a week looks like

```
Mon 8:40  (scheduled)  /scout → /rank        "6 new roles worth a look; 2 strong fits"
Mon 9:15  you          /apply 1               evaluation, tailored CV + letter, reviewer pass, files
Mon 9:40  you          /fill stripe__staff…    form filled in Chrome, stopped before Submit; you submit
Thu 18:00 (scheduled)  /inbox → /followup     "1 screen request (reply drafted), 2 follow-ups drafted"
Fri       you          /report                 reply rate, what's working, next week's focus
```

## Get started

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

| Command | What it does |
|---|---|
| `/setup` | Onboarding: `me/` from your CV and an interview; tracker; optional schedule |
| `/scout` | Read employer job boards and freehire for new postings matching your preferences |
| `/rank` | Score candidates (eligibility, language and logistics gates, then four dimensions); shortlist |
| `/apply <url or #>` | Evaluate, draft CV + letter, independent review, render Word/PDF/LaTeX, answer sheet |
| `/fill <key>` | Fill the employer's form in Chrome from the answer sheet; stops before Submit |
| `/tracker` | Show or update the tracker; `sync` with the sheet; `init` to build it |
| `/outcome <company> <what happened>` | Record a reply, interview, rejection or offer; set the next action |
| `/inbox` | Match job email in Gmail to applications; propose updates; draft replies |
| `/followup` | Draft follow-ups for applications that went quiet (Gmail drafts) |
| `/interview <company>` | Prep pack: company, likely questions mapped to your stories, questions to ask; mock round |
| `/upskill` | Recurring gaps across postings, and a short plan to close the top three |
| `/report` | Weekly numbers and what to change |

## What's in the repo

```
CLAUDE.md                     the agent's operating rules
.claude/commands/             one file per workflow above
.claude/skills/career-agent/  evaluation, writing, forms, safety, tracker and sources references
.claude/agents/               the independent application reviewer
me.example/                   templates /setup copies to me/
tools/scout/                  job readers, posting guard, eligibility gates, dedupe (TypeScript → one bundled file)
tools/cv/render.py            CV and letter: YAML → Word, LaTeX, PDF
tools/tracker/                tracker schema, local record, Google Sheet builder
data/companies.csv            curated employer job boards
data/sponsors/                visa-sponsorship evidence (US, UK, IE, CA public data)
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
`writing-style.md`, `config.yaml`, `state/`, and one folder per application with the exact posting,
CV, letter and answers you sent. It's plain text you can read and edit. Delete the folder and nothing
about you remains in the framework.

## Contributing

Issues and PRs welcome: new employer boards in `data/companies.csv`, readers for more job systems,
better evaluation rules. Run the checks before opening a PR:

```
cd tools/scout && npm test && npm run typecheck && npm run build && cd ../..
python -m pytest tests
```

## Credits

The evaluation gates, echo-trap rules, posting guard and drafter–reviewer flow build on
[ai-job-search](https://github.com/ai-job-search-dev/ai-job-search) by Mads Lorentzen (MIT). See
`THIRD_PARTY_NOTICES.md`.

## License

MIT. See `LICENSE`.
