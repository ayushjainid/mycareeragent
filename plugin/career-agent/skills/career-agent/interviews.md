# Interview rounds and rubrics

Used by `/interview`, `/mock`, `/debrief` and `/practice`. Scores are 1–4: 1 no hire, 2 lean no,
3 lean hire, 4 strong hire. Log every mock with `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py log`.

## Round types and what each rubric scores

| Type (`--type`) | Dimensions (score each 1–4) | A 4 looks like |
|---|---|---|
| `coding` | problem-solving, correctness, code quality, communication, testing | Clarifies, picks a sound approach, clean code, tests edge cases unprompted, talks while working |
| `practical-coding` | progress (levels passed), design-for-change, correctness, speed | Levels 1–3 in the time, code that absorbs each new level without rewrites |
| `system-design` | requirements, high-level design, deep dive, trade-offs, communication | Asks about scale and users first, a design that fits them, goes deep on the hard part, names what it gives up |
| `decomposition` | structure, prioritisation, depth, customer framing, communication | Turns a vague customer problem into ordered, testable pieces; checks assumptions with the "customer"; knows what to build first and why |
| `customer-scenario` | discovery, empathy, technical judgement, pushback, next steps | Finds the real need behind the ask, says no where needed, leaves a concrete plan |
| `behavioral` | situation clarity, ownership, action detail, result with numbers, reflection | STAR in under 2 minutes, "I" not "we", a real number, what they'd do differently |
| `presentation` | story, clarity, audience fit, handling questions | One message, evidence for it, answers questions directly |
| `negotiation` | anchor, reasons, handling pushback, trading components, close | See negotiation.md |

FDE and applied-AI loops usually combine practical coding, decomposition and customer scenarios; solutions
architect loops add a presentation. Map the company's loop with `/loop` (`${CLAUDE_PLUGIN_ROOT}/data/loops/`, sourced).

## Running a mock (`/mock`)

1. Ask the round type and company (if any); read the company's prep pack if `/interview` made one.
2. Run it like the real thing: one question, then wait. For decomposition and customer scenarios, use a
   scripted scenario (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/scenarios.py next --round <type>`, then
   `scenarios.py show <id> --as interviewer`): play its persona, reveal each hidden fact only when its
   `reveal_when` condition is met, use its pushback, and score with its rubric. Show the candidate only
   `--as candidate`. For behavioral rounds, ask questions from `${CLAUDE_PLUGIN_ROOT}/data/questions/behavioral.yaml` and
   check answers against the story bank (`me/stories.yaml`).
3. Keep time. Stop at the real round's length.
4. Score each dimension with one line of evidence (a quote of what they said), then the overall score.
   Be calibrated: a 3 means you'd argue to hire on this round alone.
5. Give the two changes that would most raise the score, specific to what happened.
6. Log it (for a scenario, put `scenario:<id>` in `--notes` so `scenarios.py next` rotates). Show the
   trend (`mocks.py trend --type <type>`).

## Debrief after a real round (`/debrief`)

Within a few hours, while it's fresh: questions asked (as close to verbatim as remembered), what went
well, what didn't, interviewer names and roles, signals (pace, follow-ups, "next steps" language), and
what to prepare for the next round. Save to `me/applications/<key>/debrief-<round>.md`; feed the next
prep pack. Never guess the outcome from signals; say what they suggest and how often that holds.

## Live assessments

The agent never works on a live assessment, take-home with an integrity policy, or interview in
progress: no answers, no code, no hints during it. It helps before (practice in the same format, the
`${CLAUDE_PLUGIN_ROOT}/tools/practice` kit) and after (debrief, what to study).
