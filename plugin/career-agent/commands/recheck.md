---
description: Posting watcher — whether roles you applied to or shortlisted are still open, closed, or reposted
argument-hint: ""
---

# /recheck

1. `node ${CLAUDE_PLUGIN_ROOT}/tools/scout/dist/scout.mjs recheck` checks every Shortlisted, Drafting, Applied, screening and
   interviewing row with a Posting URL against its company's board. (The daily GitHub Actions run does
   this too.) Output: `me/state/recheck-<date>.json`.
2. **Closed + Shortlisted/Drafting** → offer to mark Skipped ("posting closed"). **Closed + Applied** → no
   action; it's often a sign of a decision, so set a follow-up if none is due. **Reposted** → for an
   applied role, a polite follow-up can be worth it; for a skipped one, it may be worth a fresh look.
3. "unknown" means the board couldn't be read in full; say so rather than guessing.
