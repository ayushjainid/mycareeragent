---
description: Find the likely hiring manager or team lead for a role from public sources, and draft a short note (you send)
argument-hint: "<application key or company + role>"
---

# /hiring-manager

Read `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/outreach.md` first: public professional information only, no
LinkedIn automation, no personal emails guessed, drafts only.

1. From the posting, work out the team and level of the likely manager (e.g. "Engineering Manager,
   Applied AI" for a senior FDE role).
2. Look in public sources: the company's team, blog and engineering pages; conference talks; GitHub
   orgs; press releases; the user's own network export (`node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs referrals
   match`). Use WebSearch for "<company> <team> engineering manager" style queries. Don't open
   linkedin.com; a search result snippet naming a person is fine as a lead, and the user can check
   the profile themselves.
3. Give up to three candidates with the evidence for each and a confidence (likely / possible). Say so
   when you can't tell; never present a guess as fact.
4. Draft a short note (under 120 words) for the channel the user chooses: why this team, one specific
   piece of the user's work that maps to it, a light ask. Use a contact route the person publishes
   (company form, public email, a platform the user messages from by hand).
5. If the user sends it, record it with `/asks add --source hiring-manager`.
