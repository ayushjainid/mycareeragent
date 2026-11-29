# Application forms

Used by `/apply` (to prepare an answer sheet) and `/fill` (to put it into the employer's form).

## Answer classes

| Class | Examples | Source | If missing |
|---|---|---|---|
| **Identity** | Name, email, phone, address, LinkedIn/GitHub URLs | `me/cv.yaml` basics | Ask |
| **Sensitive** | Work authorization, sponsorship now/future, visa type and expiry, salary expectation, notice period, start date, relocation, willingness to travel, criminal record, background check consent, references, previous employment at this company, non-compete | `me/answers.md`, **copied as written** | Leave blank, list for the user, offer to save their answer |
| **Voluntary self-ID** | Gender, race/ethnicity, veteran, disability, sexual orientation | `me/answers.md` self-ID section | Choose "I don't wish to answer" if offered; else leave blank and list |
| **Experience fields** | Employer, title, dates, degree, school | `me/cv.yaml` | Ask |
| **Free text** | "Why this company?", "Describe a project…" | Drafted per writing.md from `me/` facts | Draft; the user approves |
| **Knockout yes/no** | "Do you have 5+ years of Go?" | The truth from `me/cv.yaml`/`profile.md` | Ask; never round up |

Rules:
- **Never infer a sensitive answer.** A US address does not mean US work authorization; a past visa
  does not mean a current one. Picking the "likely" option is how applications get rejected or
  rescinded.
- **Country matters.** `me/answers.md` keeps work-authorization answers per country. A question on a
  UK form uses the UK answer.
- **Salary:** use the bank's answer for the posting's country and currency. If the form forces a
  single number and the bank has a range, use the bank's stated number for that case, or ask.
- **Dropdowns:** pick the option that matches the bank's answer exactly in meaning. If none does,
  leave it and list it.
- **Yes/no for sponsorship:** forms ask two different things: "Are you legally authorized to work in
  X?" and "Will you now or in the future require sponsorship?" Answer each from its own line in the bank.

## Answer sheet (`me/applications/<folder>/answers.md`)

`/apply` writes one per application so `/fill` and the user see exactly what will be entered:

```
# Answers: <Company> — <Role>
Form: <URL>   Prepared: <date>

| Field (as the form words it) | Answer | Source |
|---|---|---|
| Are you legally authorized to work in the US? | Yes | answers.md › US › authorized |
| Will you require sponsorship? | Yes | answers.md › US › sponsorship |
| Desired salary | 210000 | answers.md › US › salary |
| Why do you want to work here? | <draft> | drafted, approved <date> |

Still needed from you:
- <field>: <why it isn't in the bank>
```

## Uploads

CV and letter files come from the application folder (`cv.pdf`, `cover-letter.pdf`, or `.docx` when
the form asks for Word). Use the file the user approved; never re-render silently before upload.

## After filling

Hand over with: the URL, what was filled, what was left blank and why, and the reminder that the user
reviews and submits. When the user says they submitted, run `/tracker` to set Status = Applied.
