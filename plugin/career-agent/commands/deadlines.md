---
description: Offer deadlines in one place, and an honest extension-request draft when one is close
argument-hint: "[list | draft <company>]"
---

# /deadlines

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/comp/deadlines.py list` → open offers with deadlines, days left, urgency (from
   `me/offers.yaml`; mark accepted or declined offers with `status:`).
2. When one is within a week and other processes could still produce an offer (`/timing`):
   `deadlines.py draft "<Company>"` → a short extension request to edit. Only mention other processes if
   they're real. Send nothing; the user sends.
3. `/plan` and `/brief` include deadlines automatically. Before deciding: `/offer`, `/switch`, `/negotiate`.
