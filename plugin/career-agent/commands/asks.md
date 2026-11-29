---
description: Track referral requests — who you asked, nudge once, and what actually turns into interviews
argument-hint: "add | due | stats | list | update <id> …"
---

# /asks

Referral requests are tracked in `me/network/asks.csv` (`${CLAUDE_PLUGIN_ROOT}/tools/insights/asks.py`), separate from the
application tracker, so you can see which kind of ask works.

- **After drafting a referral message** (`/referrals`), once the user says they sent it:
  `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/asks.py add --company … --role … --key <tracker key> --contact "<name>" --channel email|linkedin-dm|text|in-person --warmth close|worked-together|alumni|cold --source referrals-match|manual`
- **What's due**: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/asks.py due` → asks with no reply after 5 days get one nudge
  (draft it, short and easy to ignore); after a nudge plus 5 more days, let it go and mark it `no-reply`.
- **Record replies**: `asks.py update <id> --status replied|referred|declined|no-reply [--outcome interview|rejected|…]`.
  A referral that's submitted → also update the tracker's Referral column.
- **What works**: `asks.py stats` → reply and referral rates by warmth, source and channel. With fewer
  than 10 asks in a group, say it's too early to tell.

Never message anyone automatically; drafts only.
