---
description: Recruiter-search profile rewrite — LinkedIn headline, About and skills, and a GitHub profile README, written for the searches your target recruiters run (you paste them)
argument-hint: "[linkedin|github|both]"
---

# /profile

No LinkedIn automation: Claude writes drafts; the user pastes them in.

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/keywords.py top` → the skills and titles that recur in the user's recent target
   postings. Read `me/cv.yaml`, `me/profile.md`, `me/writing-style.md`, and the base CVs (`/bases`).
2. Draft, in the user's voice:
   - **Headline** (under 220 characters): target role words recruiters search ("Forward Deployed Engineer",
     "Applied AI"), plus one proof point from the CV.
   - **About** (150-250 words): what they build, for whom, two numbers from the CV, what they want next.
   - **Skills**: the top 10 that are both in demand and on the CV, most important first.
   - **Featured**: proof project, posts (`/footprint`), portfolio.
   - **GitHub profile README**: one line on what they build, pinned projects with one line each, contact.
3. Check the draft: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/keywords.py check draft.txt` → coverage of in-demand terms the CV
   supports. Never add a skill or claim that isn't in cv.yaml or profile.md; list "in demand, not on your
   CV" separately as things to learn, not to claim.
4. Mention LinkedIn's "Open to work" (recruiters only) setting and the job-title and location fields;
   don't change anything on the user's behalf.
