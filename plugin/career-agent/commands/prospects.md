---
description: Reach out before a role is posted — companies showing hiring signs with no open role for you yet, and a note to send
argument-hint: "[--days 60]"
---

# /prospects

1. Gather signals: `/signals` for watchlist feeds, plus a web search for recent funding rounds and
   enterprise launches among late-stage enterprise-AI startups in the user's space. Add each find with a
   source: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/prospects.py --add "Company, what happened, https://source"`.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/prospects.py` ranks companies by signal strength and preference, leaving out any
   where the user already has an open role or application (apply to those instead), and shows each one's
   US sponsor record. Check stability too (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/sponsors/stability.py "<Company>"`).
3. For the top three: find the right person (`/hiring-manager`), then draft a short note (under 120 words)
   tied to the signal ("Saw you opened a New York office for enterprise deployments…"), one specific piece
   of the user's work, and a light ask. Outreach rules: `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/outreach.md`.
4. Drafts only. If the user sends one, record it with `/asks add --source prospect`.
