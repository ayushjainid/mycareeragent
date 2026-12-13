---
description: Timed practice for 4-level coding assessments (in-memory DB, bank system, rate limiter) with level-by-level tests
argument-hint: "[list | new <problem> | test <workspace> <level> | done <workspace>]"
---

# /practice

The CodeSignal-style "industry coding" format: one problem, four levels that build on each other,
about 90 minutes. Read `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/interviews.md` (practical-coding rubric).

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/practice.py list`, then `new <problem>` to make a workspace in `me/practice/`.
2. Tell the user to set a 90-minute timer and work in `solution.py` themselves. Read only the level
   descriptions with them; don't write the solution.
3. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/practice/practice.py test <workspace> --level N` when they say a level is done. Show
   the failing assertions; explain what the test expects, not how to code it.
4. At the end: `practice.py done <workspace> --minutes M --notes "…"`, then review their code against
   the rubric (design-for-change matters most: did each level fit without a rewrite?), score it, and
   log the mock (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py log --type practical-coding …`).

If the user asks for help during a real assessment, decline and offer a debrief afterwards
(interviews.md, "Live assessments").

Problems include `in_memory_db`, `bank_system`, `rate_limiter`, `llm_tool_loop` (an agent tool-use
loop: dispatch, retries, budgets, tracing) and `log_ingest` (parse, dedupe, window, backfill). Add your
own with the layout in CONTRIBUTING.md; `practice.py verify` checks the reference solutions.

The 90-minute clock starts at `new`; you see one level at a time, and passing `test --level N` reveals
the next. `practice.py status <workspace>` shows time left and when each level was passed; `done` records it.
