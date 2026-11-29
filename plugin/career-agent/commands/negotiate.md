---
description: Negotiation coach — plan the ask from market data and your offers, then rehearse it in a live role-play
argument-hint: "<offer or company> [plan | roleplay | debrief]"
---

# /negotiate

Read `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/negotiation.md` first. Planning, not financial or legal advice.

1. **Plan**: load the offer from `me/offers.yaml` (or add it via `/offer`). Gather the facts:
   `python3 ${CLAUDE_PLUGIN_ROOT}/tools/comp/offers.py` for the side-by-side, `python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py wage …` for the
   market percentiles for the title and area, competing offers and their deadlines, and the user's
   walk-away number and must-haves. Write the plan to `me/applications/<key>/negotiation.md`: the
   anchor and why, what to trade (base, equity, sign-on, level, start date, remote, visa/green-card
   commitments), the order to ask in, and lines for the hard moments.
2. **Role-play**: you play the recruiter, using the persona in negotiation.md for that company size.
   Push back realistically ("this is our standard band", "we need an answer by Friday", "equity is
   fixed at this level"). One turn at a time; stay in character until the user says stop.
3. **Debrief**: score with the rubric in negotiation.md (1–4), log it with
   `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/mocks.py log --type negotiation --score N --notes "…"`, and give the two
   lines to change.
4. Never invent a competing offer or a number for the user to claim. Every figure they say on the call
   must be true.
