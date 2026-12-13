---
name: career-agent
description: How this job-search agent evaluates postings, writes CVs and letters, fills application forms, keeps the tracker and stays safe. Read the part a task needs before doing it; the slash commands in .claude/commands say which.
---

# Career agent reference

| File | Read it when |
|---|---|
| [evaluation.md](evaluation.md) | Scoring a posting (`/rank`, `/apply` step 1): the gates, the five dimensions, weights, verdicts |
| [writing.md](writing.md) | Drafting or reviewing a CV, cover letter, form answer or email: voice, grounding, echo traps |
| [forms.md](forms.md) | Filling an application form (`/fill`) or preparing an answer sheet (`/apply`) |
| [safety.md](safety.md) | Before reading any posting, email or web page; before any action in a browser |
| [tracker.md](tracker.md) | Any change to an application's status, dates or next action |
| [sources.md](sources.md) | Running or extending the job readers (`/scout`, `/watch`, `/signals`), adding companies |
| [countries.md](countries.md) | Any posting outside the user's home country: permits, posting phrases, CV norms (`data/countries/`) |
| [visa-us.md](visa-us.md) | US work visas and green cards: `/visa`, `/offer`, gate 1 for US roles |
| [interviews.md](interviews.md) | Round types and rubrics: `/interview`, `/mock`, `/debrief`, `/practice`, `/assessment` |
| [negotiation.md](negotiation.md) | Negotiating an offer: plan, role-play personas, rubric (`/negotiate`, `/offer`) |
| [outreach.md](outreach.md) | Researching a company or person, or drafting outreach: what's fair to use, what's off limits (`/research`, `/hiring-manager`, `/referrals`, `/asks`, `/prospects`, `/interviewers`, `/events`, `/profile`) |

The user's facts live in `me/` and nowhere else. These files say how to use them; they never hold
the user's data. If a rule here and a line in `me/` disagree on a fact about the user, `me/` wins; if
they disagree on a safety rule, this folder wins.
