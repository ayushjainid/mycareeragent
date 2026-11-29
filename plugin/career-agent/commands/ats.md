---
description: Check what an applicant-tracking system will read from a CV file — text layer, contact details, employers, dates, keywords
argument-hint: "<cv.pdf | cv.docx> [posting.md]"
---

# /ats

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/cv/ats_check.py <file> --cv <the cv.yaml it was rendered from> [--posting <posting.md>] [--max-pages N]`.
2. Report PASS/FAIL and each issue in plain words, with the fix:
   - no text / too short → the PDF is an image; re-render from YAML (never upload a scanned CV);
   - a required string missing → an employer, school, name or email didn't survive extraction; usually
     a ligature or unusual character, so re-render;
   - non-ASCII date dash → re-render (the renderer writes plain hyphens);
   - keyword gap → posting skills the user has but the text doesn't show. Add them to the tailored
     CV only if `me/cv.yaml`/`me/profile.md` support them (writing.md, rule 3);
   - reading order / wide gaps → a two-column layout; use the single-column templates.
3. `/apply` runs this on every rendered CV before hand-over.
