---
description: Build a tailored application for one posting — evaluate, draft CV and letter, independent review, render Word/PDF/LaTeX, answer sheet
argument-hint: "<posting URL | shortlist number | pasted posting>"
---

# /apply

Drafter–reviewer workflow. Facts only from `me/`; the user approves before anything is final and
always submits themselves.

**Standing rule:** when the user supplies or corrects a fact during this command, write it to
`me/profile.md` (and `me/cv.yaml` if it belongs on the CV) right away. Facts left in chat get stripped
by the grounding audit next time.

## 0. Get the posting

- Shortlist number → the row from the latest `/rank` report (its Posting URL).
- URL → `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs fetch <url>` (robots-aware, JSON-LD aware, guarded). If it's an
  aggregator, find the employer's own posting and use that. If the fetch is refused, ask the user to
  paste the posting; don't work around the block. Never fetch linkedin.com.
- Pasted text → save to a temp file and run `scout guard` on it.
- Show the guard verdict line. Extract company, role, location, requisition id, deadline, language,
  and the apply URL. Classify the host (safety.md).

Folder: `me/applications/<key>/` with key = scout key (`<company-slug>__<title-slug>`). Save the posting
text verbatim as `posting.md` with the URL and date on top.

## 1. Evaluate

Follow evaluation.md, including sponsorship evidence (`scout sponsor`). Present the evaluation. Ask:
"Draft the application?" A FAIL gate stops here unless the user says why it doesn't apply to them.
Tracker: Status Drafting, Fit.

## 2. Draft

Read `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/writing.md` and `me/writing-style.md`.

1. Sort the posting's vocabulary into hard keywords and voice words (writing.md → Echo traps).
2. **CV:** copy `me/cv.yaml` to `me/applications/<key>/cv.yaml`. Then select, reorder and reword:
   headline and summary aimed at this role; the most relevant bullets first in each job; trim bullets
   that don't serve this posting to fit `cv.page_limit`; skills groups reordered with the posting's
   hard keywords the user really has. Never add facts.
3. **Cover letter** (when `cv.letter` is true and the form takes one): `me/applications/<key>/letter.yaml`
   with `sender: {name, email, phone, location}` (from `me/cv.yaml` basics), `date`, `recipient`
   (team or person and company, one line), `greeting`, `body` (list of paragraphs), `closing`.
   Company-specific claims must be checked at their URL (record the URL in a comment).
4. Run the grounding audit on both. Keep both drafts in context.

## 3. Independent review

Spawn the `application-reviewer` agent (`${CLAUDE_PLUGIN_ROOT}/agents/application-reviewer.md`) with the posting
text, both drafts inline, and the paths of `me/profile.md`, `me/cv.yaml`, `me/writing-style.md` and
`${CLAUDE_PLUGIN_ROOT}/skills/career-agent/writing.md`. It returns: grounding problems, echo-trap table, unaddressed
requirements, and concrete edits (`old` → `new` with a reason).

## 4. Revise

Apply every grounding fix and every clear echo-trap rewrite. Apply other edits that make the
application more specific. List what you didn't apply and why.

## 5. Render, check, look

Use the posting's country pack for paper size and footer (`--country <CODE>`, plus `--country-footer`
for Italy) and add the portfolio paragraph (`/portfolio case <role>`) to the letter when a case study
fits.

```
python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py me/applications/<key>/cv.yaml --out me/applications/<key>/cv \
  --formats <cv.formats from config> --template <cv.template> --page-limit <cv.page_limit>
python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/render.py --letter me/applications/<key>/letter.yaml --out me/applications/<key>/cover-letter --formats docx,pdf
```

Open the PDFs as images (`pdftoppm -r 70 -png`) and check: no orphaned headings, nothing spilling to
an extra page, the letter on one page. Then the ATS check on the files you'll upload:
`python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/ats_check.py me/applications/<key>/cv.pdf --cv me/applications/<key>/cv.yaml --posting me/applications/<key>/posting.md --max-pages <cv.page_limit>`
(and on `cv.docx` if Word is what the form takes). Fix every error; keyword gaps only with supported facts.

## 6. Answer sheet

Following forms.md, write `me/applications/<key>/answers.md` for the employer's form: every question you
can see or expect (open the apply page with `scout fetch` if it's public), answers from `me/answers.md`
with their source, drafted free-text answers, and the "still needed from you" list.

## 7. Hand over

Send the CV and letter files to the user (PDF and Word; LaTeX on request). Then summarise:

```
<Company> — <Role>   fit <n>
Files: cv.pdf · cv.docx · cover-letter.pdf · answers.md   (in me/applications/<key>/)
Changes from your master CV: 3 lines
Review notes not applied: …
Still needed from you: …
Apply at: <employer URL>
```

Offer `/fill <key>` if Claude in Chrome is available, and `/referrals match --companies "<Company>"`
if the user has contacts there (a referral before submitting beats one after). Tracker: Next action "Submit application",
date today. When the user says it's submitted: Status Applied, Next action "Follow up if no reply",
date +7 days. Record the tailoring choices so `/report` can compare them later (tailoring A/B log):
`python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/variants.py record <key> --tags "headline:<short>,letter:yes|no,lead:<theme of first bullet>,template:<cv.template>,referral:yes|no"`.
Keep tag values few and reusable (e.g. `lead:genai` / `lead:platform`), or nothing can be compared.

**Start from a base CV.** `python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/bases.py pick me/applications/<key>/posting.md --title "<title>"`
names the nearest approved base (`/bases`); tailor from `me/cv-bases/<family>.cv.yaml` instead of the master
CV. Free-text questions: reuse from the answers library (`/answers`). Agency involved: `/agency check` first.
