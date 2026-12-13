---
description: Run a scored mock interview (coding, system design, FDE decomposition, customer scenario, behavioral) and track your trend
argument-hint: "<type> [company]"
---

# /mock

Follow `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/interviews.md` → "Running a mock". Types: `coding`,
`practical-coding`, `system-design`, `decomposition`, `customer-scenario`, `behavioral`, `presentation`,
`negotiation` (that one runs through `/negotiate`).

- Decomposition and customer scenarios use the scripted library: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/scenarios.py next --round <type>`
  picks the one practised least; play it from `scenarios.py show <id> --as interviewer` and give the
  user only the `--as candidate` brief.
- Behavioral uses `${CLAUDE_PLUGIN_ROOT}/data/questions/behavioral.yaml` and checks each answer against `me/stories.yaml`
  (`/stories`): flag numbers that differ from the story bank.

1. If a company is named, load its prep pack (`me/applications/<key>/interview-*.md`) and pitch the
   question at that company's level and domain. Voice mode works well for decomposition and behavioral.
2. Run it, then score each dimension (1–4, one line of evidence each) and the round overall.
3. Log: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py log --type <type> --score <n> --rubric "dim=n,…" --minutes <m> --source "Claude" [--company X] --notes "<the two things to change>[; scenario:<id>]"`.
4. Show `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py trend --type <type>`: rounds, last-3 average, change since the
   first three, the weakest dimensions, and whether they look ready (3+ rounds averaging 3.0+).
5. Suggest the next mock: the weakest dimension, in a new question.

## Voice mocks and delivery

Run any round in voice mode for delivery practice. Afterwards, save the transcript (the voice-mode
transcript, or any recording's) and run `python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/delivery.py transcript.txt [--speaker <your label>]`:
pace, filler words, hedging, answer length, "I" vs "we", and how early the result comes. Give the top
two fixes, and log them in the mock notes. Pitches have their own drill: `/pitch`.

System design rounds for AI roles use the scripted scenarios too:
`python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/scenarios.py next --round system-design` (enterprise RAG, agent platform, eval
pipeline, cost and latency). Questions that keep coming up in real interviews: `/questions drill`.
