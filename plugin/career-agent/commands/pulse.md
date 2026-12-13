---
description: Market pulse from your own job-finder history — postings per week, who's hiring more or less, and pay ranges over time
argument-hint: "[--weeks 8] [--kind forward-deployed]"
---

# /pulse

`python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/pulse.py [--weeks 8] [--kind …]` reads everything the job finder has seen.
Report the trend in two or three sentences and say plainly that it's the user's slice of the market (their
sources, roles and countries), not the whole market.
