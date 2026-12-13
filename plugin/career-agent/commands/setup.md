---
description: Onboard a new user — build me/ from their CV and a short interview, and create the tracker
argument-hint: "[path or link to your current CV]"
---

# /setup

Goal: a complete `me/` folder the other commands can trust, in one sitting of about 20 minutes.
Re-running `/setup` on an existing `me/` updates it; it never wipes it.

## 0. Prepare

1. If `me/` doesn't exist, copy `${CLAUDE_PLUGIN_ROOT}/me.example/` to `me/` and create `me/state/` and `me/applications/`.
2. Check tools: `node --version` (≥ 20), `python3 -c "import yaml, docx"` (else
   `pip install -r ${CLAUDE_PLUGIN_ROOT}/requirements.txt`), and whether `xelatex` or `soffice` exists (PDF route).
   Report what's missing in one line each with the install command; continue anyway.
3. Tell the user what's about to happen: import the CV, about ten questions, then the tracker.

## 1. Import the CV

From `$ARGUMENTS`, an attached file, or ask for one (PDF, Word, LaTeX, text, or a LinkedIn PDF export
that the user downloaded themselves; never log into LinkedIn).

- Extract into `me/cv.yaml` following `${CLAUDE_PLUGIN_ROOT}/me.example/cv.yaml`'s schema exactly. Keep the user's wording;
  fix only obvious typos. Dates as `YYYY-MM`. Keep every bullet, even weak ones; `/apply` selects later.
- Render it once: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py me/cv.yaml --out out/cv --formats docx,pdf`, look at the
  PDF, and show it to the user: "this is your CV as the agent sees it; anything wrong or missing?"
  Fix what they say.

## 2. Profile interview (`me/profile.md`)

Ask in small groups (AskUserQuestion where the answer is a choice, plain questions otherwise). Prefill
from the CV and ask the user to confirm rather than asking from scratch.

1. Target roles (two to four titles) and seniority; roles to exclude.
2. Countries and cities; remote preference; relocation; travel limit.
3. Pay: currency, base floor, total target.
4. Strongest skills, adjacent skills, gaps they know about.
5. What energises them and what drains them at work.
6. Three to five career goals for the next move.
7. Two or three STAR stories they're proud of (situation, task, action, result, with numbers they
   can stand behind).
8. Languages and levels.

Write `me/profile.md` and `me/preferences.yaml` from the answers. Show both files.

## 3. Answer bank (`me/answers.md`)

Explain once: "These are the only answers the agent will ever put in sensitive form fields. If one is
missing, it asks you instead of guessing." Then go section by section through `${CLAUDE_PLUGIN_ROOT}/me.example/answers.md`:
work authorization **per target country** (authorized now? sponsorship now or later? visa type and
expiry), salary expectation per country, notice period, earliest start, relocation, background check,
criminal record question (their chosen wording), references policy, and voluntary self-ID (offer
"I don't wish to answer" as the default for each). Record answers verbatim.

Set `needs_sponsorship` and `work_status` in `me/preferences.yaml` to match.

## 4. Writing style (`me/writing-style.md`)

Ask for two or three things they wrote themselves (an email, a cover letter, a post). Note sentence
length, formality, words they use and avoid, how they open and close. If they have none handy, ask
five quick preference questions instead. Write `me/writing-style.md`.

## 5. Tracker

Ask: Google Sheets (recommended) or a local CSV only.
- **Google Sheets:** needs the Google Drive and Google Sheets connectors. If either is missing, show the
  connect card and continue with CSV until they're on. Then follow "Creating the sheet" in
  `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/tracker.md`, save `sheet_id`/`sheet_url` to `me/config.yaml`, and link
  the sheet.
- **CSV:** set `tracker.backend: csv`. The record is `me/state/applications.csv`.

## 6. Optional modules (ask once each; each takes a few minutes)

- **Watchlist** (`/watch`, `/signals`): 10–30 target companies with their job boards and news feeds,
  into `me/watchlist.yaml`.
- **US visa timeline** (`/visa`), if the user is on a work visa: dates into `me/immigration.yaml`.
- **Contacts** (`/referrals import`): their LinkedIn data export and/or Google Contacts CSV.
- **Portfolio** (`/portfolio add`): one or two case studies.

## 7. Connections and schedule (optional, ask once each)

- Gmail connector: lets `/inbox` read application replies and draft follow-ups (drafts only).
- Google Calendar connector: lets `/interview` see interview times.
- Claude in Chrome: lets `/fill` fill application forms (never on linkedin.com; never submits).
- Scheduled tasks: a weekday morning `/scout` + `/rank`; `/watch` two or three times a day; a weekly
  `/inbox` + `/followup` + `/signals` + `/digest`. Create them with the session's scheduling tools if the
  user says yes; use times outside 6–9am Pacific.

## 8. Finish

Run `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs run --limit 20` as a first scout. Summarise in three lines: what's
in `me/`, where the tracker is, and how many candidates the first scout found ("run /rank to score
them").

## Keep me/ safe, and switch it on

- **Private home for me/** (`/sync`): ask the user to create an empty **private** GitHub repo (e.g.
  `mycareeragent-me`), then `python3 ${CLAUDE_PLUGIN_ROOT}/tools/common/mesync.py init --remote <its URL>` and copy
  `templates/me-repo/` (README, .gitignore, `.github/workflows/scout.yml`) into `me/`. If they'd rather not
  use GitHub, offer a Drive backup (`mesync.py pack`, then upload). Without one of these, me/ lives only
  where this session runs.
- **Where the job finder runs**: Claude's cloud sessions may not be allowed to reach job boards. The
  private repo's GitHub Actions workflow reads them on a schedule; or the user can allow the board hosts
  in claude.ai Settings > Capabilities; or run sessions on their own computer.
- **Base CVs**: offer `/bases` for the two or three role families they target.
- **Re-score**: after a new resume, run `/rescore` so recent roles are judged on the new CV.
- **Scheduled tasks** (ask first): morning `/brief`; daily `/rank` of what the scout run found;
  `/fastlane` and `/replies` a few times a day; weekly `/plan --retro`, `/recheck`, `/coverage`.
- **Try first**: `/demo` runs everything on a made-up person.
