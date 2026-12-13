---
description: Build an interview prep pack for an application — company, role, likely questions, your stories, questions to ask
argument-hint: "<company or key> [round: screen | technical | system design | behavioral | onsite]"
---

# /interview

1. Load `me/applications/<key>/` (posting, evaluation, CV sent, letter) and `me/profile.md`. If the
   Calendar connector is on, find the interview event for time and interviewer names.
2. Company research: `me/research/<company-slug>.md` if `/research` made one (else run it), and the
   loop map (`/loop <company>`) for what this round grades. Then the official site, engineering blog, recent
   news, product docs. Interviewer background only from what they've published professionally; no
   personal details. Every fact keeps its URL.
3. Write `me/applications/<key>/interview-<round>.md`:
   - **The role in two sentences** and what the team likely needs in the first six months.
   - **Your pitch** (60–90 seconds), from the CV that was sent, in the user's voice.
   - **Likely questions** for this round: 8–12, each mapped to a story from `me/stories.yaml` (`/stories`)
     or to a technical area. Mark questions where no story fits: those are the prep gaps.
   - **Technical prep** (technical/system-design rounds): topics from the posting's stack with a
     short checklist each; one or two practice problems at the right level.
   - **Gaps and how to talk about them**, from the evaluation.
   - **Questions to ask** (5–7), specific to what the research found.
   - **Logistics:** time zone, format, who, what to have open. Sponsorship timing questions use the
     answer bank's wording.
4. Offer a mock round (`/mock <type> <company>`), scored on the rubric in
   `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/interviews.md` and logged so the trend shows. For practical coding
   rounds, `/practice` in the same format.
5. The night before: `/dayof <key> <round>` for a one-page packet.
6. After the interview: `/debrief <company> <round>` (questions asked, gaps, thank-you drafts) and
   `/outcome`. Scheduling requests: `/schedule`.

Named interviewers: `/interviewers <key> "Name, role"` adds their public work to the day-of sheet.
