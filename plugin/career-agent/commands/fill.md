---
description: Fill an employer's application form in Chrome from the prepared answer sheet — never submits
argument-hint: "<application key | form URL>"
---

# /fill

Uses Claude in Chrome. Read the `chrome-browser` skill (if listed) and
`${CLAUDE_PLUGIN_ROOT}/skills/career-agent/safety.md` and `forms.md` first.

## Refuse up front
- Any linkedin.com URL: say LinkedIn isn't automated; find the employer's own posting or the user
  applies by hand.
- No answer sheet: run `/apply` first (or build `answers.md` now from forms.md, then continue).

## Steps

1. Load `me/applications/<key>/answers.md`, the CV and letter files, and `posting.md`.
2. Check the form's host against safety.md's ATS list or the employer's domain. Unverified host →
   stop and ask.
3. Open the form in a new tab. If it needs an account or sign-in, stop: the user signs in, then says
   "continue". Never type passwords or codes.
4. Fill page by page:
   - Identity and experience fields from the sheet.
   - Sensitive fields only with the sheet's bank-sourced answers, matched to the form's exact options.
   - Free text: the approved drafts only; for a question the sheet doesn't cover, look in the answers
     library (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/answers_lib.py find "<question>"`), adapt the closest answer, and
     ask the user to approve it before filling (then `answers_lib.py used <id> --key <key>`).
   - Uploads: the approved `cv.pdf` / `cover-letter.pdf` (or `.docx` if the form asks for Word).
   - A question the sheet doesn't cover → leave it, note it.
   - Read each page back after filling; fix mismatches.
5. On the final review page, **stop**. Do not click Submit / Apply / Send / Confirm.
6. Hand over:

```
Filled: <form URL>
Pages done: 4 of 4 — stopped at the review page; nothing submitted.
Left for you: <field> (why) …
Check before submitting: salary field shows "210000"; sponsorship = Yes.
```

7. When the user confirms they submitted: tracker Status Applied (tracker.md), Applied on today,
   Next action "Follow up if no reply" in 7 days. Add new answers they gave to `me/answers.md` if they
   say so.

If a page shows a CAPTCHA, an assessment, a video interview, or asks for payment: stop and hand over.
