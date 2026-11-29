# Negotiation

Used by `/negotiate` and `/offer`. Planning help, not financial or legal advice.

## Principles

- **Every number is true.** The user never claims an offer, a band or a current salary they don't
  have. Competing offers are named only if real; "I'm in final stages elsewhere" only if true.
- **Anchor on market and level, not need.** Use the role's market percentiles (`visa.py wage`, public
  pay data) and the level's scope. Personal costs aren't arguments.
- **Negotiate the package.** Base, sign-on, equity (amount, vesting, refresh), level/title, start date,
  remote, relocation, and for visa holders: H-1B transfer costs, green-card filing timeline (PERM start
  date in writing), and what happens to it if they leave.
- **Ask, then be quiet.** One clear ask with a reason, then let them respond.
- **Get it in writing** before resigning: final offer letter, and any visa or green-card commitments.
- **Know the walk-away** before the call, and don't reveal it.

## Plan template (`me/applications/<key>/negotiation.md`)

1. The offer as written, and total first-year and four-year value (`${CLAUDE_PLUGIN_ROOT}/tools/comp/offers.py`).
2. Market: p50/p75/p90 for the title and area, and what peer companies pay for the level.
3. Leverage: competing processes and their timing (`/timing`), scarcity of the skills, how much they
   want the user (signals from the loop).
4. The ask: target number per component, the anchor, and the order (level first, then base, then
   equity, then sign-on to close a gap).
5. Concessions the user would trade, and the walk-away.
6. Lines for hard moments: "That's our standard band" · "We need an answer by Friday" · "Equity is
   fixed" · "What's your current salary?" (where asking is legal, the user can decline: "I'd rather
   focus on the value of this role; based on market data for this level I'm looking at …").

## Role-play personas

| Persona | Behaviour |
|---|---|
| Big-tech recruiter | Friendly, process-bound, bands; moves sign-on and equity more than base; cites "leveling committee". |
| Growth-stage startup | Equity-heavy, base tight, can flex on title and start date; founder may join. |
| AI lab / hot startup | Confident, "we have lots of candidates"; flexes on equity for strong signals. |
| Enterprise / bank | Slow, HR-led, rigid base bands, bonus targets; relocation and sign-on negotiable. |

Pushback: open with the offer, resist the first ask once, ask for a competing offer, set a deadline,
offer a small concession, and only move further for a clear, true reason.

## Rubric (1–4)

| Score | Meaning |
|---|---|
| 1 | Accepted the first number, apologised for asking, or revealed the walk-away. |
| 2 | Asked, but without a reason or a number; folded at the first pushback. |
| 3 | Clear anchored ask with a market reason; handled pushback; traded components. |
| 4 | All of 3, plus kept it collaborative, got commitments in writing, closed with a clear next step. |
