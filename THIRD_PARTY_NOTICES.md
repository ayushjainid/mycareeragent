# Third-party notices

## ai-job-search

https://github.com/ai-job-search-dev/ai-job-search

Parts of this project are adapted from ai-job-search:

| Here | Adapted from |
|---|---|
| `.claude/skills/career-agent/evaluation.md` (gates, dimensions, thresholds, research cache) | `.claude/skills/job-application-assistant/04-job-evaluation.md` |
| `.claude/skills/career-agent/writing.md` (echo traps, grounding audit) | `10-echo-traps.md`, `03-writing-style.md`, `.claude/commands/apply.md` |
| `.claude/commands/apply.md` and `.claude/agents/application-reviewer.md` (drafter–reviewer flow) | `.claude/commands/apply.md`, `.claude/agents/application-reviewer.md` |
| `.claude/skills/career-agent/forms.md` | `08-application-forms.md` |
| `tools/scout/src/core/postingGuard.ts` | `tools/posting_guard.py` |
| `tools/scout/src/core/gates.ts` | `04-job-evaluation.md` (language and eligibility gates) |
| `tools/scout/src/core/atsText.ts` | `tools/verify_pdf.py` |
| `tools/scout/src/core/formFields.ts` | `08-application-forms.md` |
| `tools/scout/src/core/followups.ts` | `.claude/commands/outcome.md` |
| job key (company + title slug) in `tools/scout/src/cli.ts` | `job_key` |

```
MIT License

Copyright (c) 2026 Mads Lorentzen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Public data in `data/sponsors/`

Derived from public government datasets (US DOL LCA disclosure data, UK Home Office register of
licensed sponsors, Ireland DETE employment permit statistics, Canada ESDC positive LMIA data). See
`data/sponsors/README.md` for sources and terms.
