---
description: Demo mode — try every command on a made-up person and saved job data before running /setup
argument-hint: ""
---

# /demo

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/demo/demo.py --tour` builds a sample user (a senior engineer on an H-1B looking for
   forward deployed roles) in a temp folder and runs the main tools against it, offline.
2. To use the commands on it in Claude Code, start a session with
   `CAREER_AGENT_ME=<that folder> SCOUT_FIXTURES=${CLAUDE_PLUGIN_ROOT}/tools/scout/test/fixtures/run`.
3. Nothing touches the user's real `me/`. When they're ready: `/setup`.
