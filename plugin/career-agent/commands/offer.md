---
description: Compare offers year by year (base, bonus, sign-on, equity, benefits), benchmark against public H-1B wages, and draft the negotiation
argument-hint: "[compare | add <company> | negotiate <company>]"
---

# /offer

Numbers come from the offer letters and the user, never estimated. Equity assumptions are shown.

## add <company>
Read the offer letter (attached, or from Gmail with the user's go-ahead). Add an entry to
`me/offers.yaml` (copy `${CLAUDE_PLUGIN_ROOT}/me.example/offers.yaml` the first time): base, bonus target, sign-on (and its
clawback), relocation, equity (type, grant value or shares/strike/preferred price, vesting schedule,
cliff, refreshers only if written), benefits worth counting, deadline, and visa terms (H-1B transfer,
premium processing, when the green card starts). Ask for anything missing; don't fill from memory.

## compare (default)
`python3 ${CLAUDE_PLUGIN_ROOT}/tools/comp/offers.py compare` and present the year 1–4 table and the four-year average, then:
- each offer's assumptions (liquidity discount, raises, refreshers) and how the ranking changes without them;
- base against the employer's declared H-1B wages for the title (`base_vs_h1b_wages`), and the market row;
- visa terms side by side (`python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py compare …` and the user's `/visa timeline`):
  a higher number that restarts the green card later can be worth less;
- non-money factors from `me/profile.md` (energisers, drains, travel, remote) in one line each.
Recommend nothing on the user's behalf beyond laying out the trade; they decide.

## deadlines and switching
`/deadlines` lists offer deadlines and drafts an extension request; `/switch` shows what accepting does to
the user's H-1B clock, green card and unvested pay, and the best resign date. Run both before deciding.

## negotiate <company>
Draft a Gmail **draft** to the recruiter (never send): warm, specific, one ask (usually base or
sign-on, or equity), backed by facts the user is willing to share (a competing offer's numbers only
with permission; public H-1B wage percentiles for the title; the scope of the role). Offer a second,
shorter version for a phone call. Follow `${CLAUDE_PLUGIN_ROOT}/skills/career-agent/writing.md` and
`me/writing-style.md`. Update the tracker's Next action (tracker.md) with the deadline.
