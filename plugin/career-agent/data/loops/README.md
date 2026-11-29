# Interview loop maps

One file per company and role family: `data/loops/<company-slug>--<role-slug>.yaml`. Shared maps are
built from the company's **own** published candidate guides and careers pages; reported experiences
(blogs, forums) may add detail but are marked `reported`. `/loop <company>` researches one into
`me/research/loops/` (private); `/contribute` can share it here.

```yaml
company: Example AI
role_family: forward deployed engineer
as_of: 2026-11-28
confidence: official            # official | mixed | reported
sources:
  - { title: "Example AI candidate guide", url: "https://example.com/careers/interviewing", kind: official }
typical_weeks: 4                # first call to offer, if stated
stages:
  - name: Recruiter screen
    format: video, 30 min
    who: recruiter
    grades: [motivation, logistics]
    prep: "Your pitch; visa and timing questions"
  - name: Technical screen
    format: shared editor, 60 min
    who: engineer
    grades: [coding, communication]
    prep: "Practical coding; talk while you work"
notes: "Anything that differs by team or level."
```

`python tools/insights/loops.py validate` checks every file; `loops.py show <company>` prints one.
