---
description: Find people you know at the companies you're applying to, warmest first, with a short referral ask to send yourself
argument-hint: "[import | match [company …]]"
---

# /referrals

Your contacts come from files you export yourself. The agent never logs into, scrapes or automates
LinkedIn, and never sends a message: it drafts, you send.

## import
Ask which exports the user has, and how to get each:
- **LinkedIn:** Settings → Data privacy → Get a copy of your data → Connections (and Messages) →
  download `Connections.csv` (and `messages.csv`). Arrives by email within minutes to a day.
- **Google Contacts:** contacts.google.com → Export → Google CSV.
- **Anything else** (alumni list, former colleagues): a CSV with `name, company, email, title`.
- **Gmail correspondents** (optional, with the Gmail connector): search the user's mail for threads
  with people at target-company domains; write them to `me/network/gmail.csv` in the generic format
  (name, company, email, last_contact as YYYY-MM-DD, messages = number of threads).

Then: `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs referrals import --linkedin <Connections.csv> [--messages <messages.csv>] [--google <contacts.csv>] [--csv <other.csv>]`.
Contacts are stored in `me/network/contacts.json` (private). Re-importing merges.

## match (default)
`node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs referrals match [--companies "A,B"]` (default: open tracker rows plus
the watchlist). For each company with contacts, show the top three by warmth with their title and why
they're warm (recent messages, email on file, recruiter). For the top contact, adapt the draft ask in
`me/writing-style.md`'s voice; keep it under 80 words, name the role and link, and make saying no easy.

Hand over the drafts as text for the user to send on LinkedIn or by email (Gmail drafts only if they
ask). Record in the tracker's Contact column who was asked and when, with Next action "Referral reply?"
in 5 days.
