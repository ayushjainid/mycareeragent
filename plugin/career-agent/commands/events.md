---
description: Networking events finder — AI meetups and target-company events near you in the next few weeks
argument-hint: "[--days 30]"
---

# /events

1. Search public listing pages (company event pages, meetup and conference sites) for AI engineering
   meetups, hackathons and company events in the user's city in the next 30 days, especially any hosted
   or sponsored by watchlist companies. No logins, no scraping behind sign-in.
2. Add each real one: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/events.py add --title … --date … --url … --host … --city … --companies "…"`.
3. `events.py upcoming` ranks them by target companies involved and how soon. Suggest one or two worth
   going to, and a one-line goal for each (who to meet, what to ask).
4. After: `events.py done <id> --met "Name (Company)"`, and offer `/asks` for anyone worth following up.
