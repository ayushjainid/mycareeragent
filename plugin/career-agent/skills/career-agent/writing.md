# Writing CVs, letters, answers and emails

The echo-trap rules are adapted from ai-job-search's `10-echo-traps.md` (MIT, see
THIRD_PARTY_NOTICES.md).

## Sources of truth

Facts come only from `me/cv.yaml` and `me/profile.md`. A tailored CV is a **copy of `me/cv.yaml`**
with entries selected, reordered and reworded. Nothing is added that isn't in those two files:
no employer, title, date, number, degree, certification or skill.

**Grounding audit** (run on every draft before showing it): list every number, date, employer, title,
tool and degree in the draft, and point each at the line in `me/cv.yaml` or `me/profile.md` that
supports it. Anything without a line is removed or turned into a question for the user.

**Write new facts back.** When the user confirms or supplies a fact mid-task ("that pipeline handled
2 PB a day"), add it to `me/profile.md` (and to `me/cv.yaml` if it belongs on the CV) before using it.
A fact that exists only in chat will be stripped by the next session's audit.

## Voice

Read `me/writing-style.md` first; it overrides anything below that conflicts with it.

- Plain, specific, first person in letters; no first person in CV bullets.
- Lead CV bullets with what changed: the result, then how. "Cut nightly batch time from 6h to 40m
  by moving joins into BigQuery," not "Responsible for optimizing pipelines."
- One number per bullet where one exists in the sources. Never invent one to fill the pattern.
- Cut words that claim instead of show: passionate, leverage, robust, cutting-edge, synergy,
  results-driven, proven track record, spearheaded (unless the user writes that way).
- No em-dash chains, no rule-of-three padding, no "not X, but Y" openers.
- Letters: under one page, three to five short paragraphs. Open with why this role, with something
  specific to the team or product (verified at its URL). Answer the posting's main requirements
  with evidence. Address real gaps in one honest sentence each. Close with availability, in the
  user's words from `me/answers.md` if it's a logistics fact.

## Echo traps

A recruiter who sees their own sentences handed back reads the application as generated from the
posting. Sort the posting's vocabulary before writing:

| Class | Examples | Rule |
|---|---|---|
| **Hard keywords** | Tools, methods, certifications, the job title, domain nouns: Kubernetes, RAG, PCI-DSS, "Staff Software Engineer" | Reuse exactly when the sources support them. ATS matching is literal. |
| **Voice words** | Informal or company-coined phrasing: "messy problems", "ship fast and break things", "builders", "own the outcome" | Never reuse as the user's own words. Say it in the field's normal register. |

- **Spoken-word test** for anything that isn't a hard keyword: would the user say this word unprompted
  in an interview about their own work? If not, it doesn't go in.
- **Phrase lifts:** any run of 5+ words copied from the posting (outside quotes) is a lift, except
  names, titles, tool lists and stock phrases with no content. Rewrite from the user's facts and let
  the keywords fall into place.
- **Website echoes:** the same rule applies to the company's mission statements and slogans. Use facts
  (products, offices, recent launches), not their marketing sentences.
- Quoting the posting openly ("Against your 'what you'll do' list:") is fine and honest.

The reviewer returns every hit as a row: `trap | draft text | source text | rewrite`. The drafter
rewrites every clear hit and lists borderline ones as "your call".

## Requirement coverage

Every requirement the posting states is either matched with evidence or acknowledged as a gap, never
silently skipped. A gap gets one sentence: what's adjacent and true, or how the user would close it.

## Page limits

CV: `cv.page_limit` from `me/config.yaml` (default 2). Letter: 1 page. When over, cut words, not type
size or margins (`${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py` warns when a PDF runs long).

## Emails

Follow-ups and recruiter replies are drafted in Gmail as drafts only. Short: three to six sentences.
Subject lines keep the thread's subject. Never send; the user sends.
