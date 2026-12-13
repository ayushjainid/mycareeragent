# US work visas and green cards, for job changes

Used by `/visa`, `/offer` and `/rank` (gate 1). This is planning knowledge, not legal advice: every
plan ends with "confirm with an immigration attorney before you resign or sign".

## The rules `${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py` applies

| Rule | What it means for a job change |
|---|---|
| H-1B six-year limit | Six years total in H-1B (and L) status. Days spent outside the US can be added back ("recaptured") with travel proof. |
| H-1B portability (AC21 §105) | Already counted against the cap, so a new employer files a change-of-employer petition: no lottery. Work can usually start once it's filed, if status is valid. |
| 1-year extensions (AC21 §106(a)) | Past six years, if a PERM or I-140 was filed 365+ days before the six-year date and is still pending or approved. |
| 3-year extensions (AC21 §104(c)) | Past six years, with an approved I-140 whose priority date isn't current (the India and China backlogs). Works with a new employer too. |
| I-140 retention (8 CFR 205.1(a)(3)(iii)(C)) | An I-140 approved for 180+ days isn't revoked if the employer withdraws it. The priority date carries to a new employer's I-140. |
| I-485 portability (AC21 §204(j)) | I-485 pending 180+ days with an approved I-140: move to a same-or-similar job without a new PERM (Supplement J). |
| New employer, new PERM | Otherwise the green card restarts: PERM (with prevailing wage and recruitment) then I-140. Use each employer's PERM median days from `visa.py employer`. |
| 60-day grace period | After a job ends: up to 60 days (or until the I-94 ends) to file a new petition, change status or leave. |

## Questions to ask a recruiter (put them in `/interview` logistics)

1. Do you transfer H-1Bs, and with premium processing?
2. When do you start the green card for new hires (day one, after 6 months, after 1 year)? EB-2 or EB-3 for this role?
3. If I have an approved I-140 with a priority date, will you file a new I-140 so I keep it?
4. Who pays the attorney and filing fees? (Employers must pay PERM costs; ask about the rest.)

## Policy watch (checked November 2026; re-check before relying on it)

- **$100,000 H-1B payment (Proclamation 10973, Sept 2025; extended to Sept 2027):** not being collected.
  The District of Massachusetts vacated the policy on June 8, 2026 (the First Circuit refused to stay
  it) and the Northern District of California blocked it on September 30, 2026. Appeals are pending.
  Even when it applied, it didn't cover a change of employer for someone already in the US in H-1B status.
- **Proposed DHS fee of $103,265 for new cap-subject H-1B petitions (Aug 2026):** a proposal, not a rule;
  it targets cap-subject petitions, not transfers.
- **Proposed end of USCIS deference for H-1B/L-1/O-1 extensions (comments closed Nov 13, 2026):** if
  finalized, extensions get re-adjudicated from scratch; build slack into timelines.

When a user's question depends on this section, search for the current status first and say the
date you checked.

## Evidence in the data

`python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/visa.py employer "<company>"` gives LCA (H-1B) filings, PERM cases, the certified
rate, median days from PERM filing to decision, and declared H-1B wages, from DOL disclosure data
refreshed quarterly. A company with many H-1Bs and no PERM cases may not sponsor green cards: ask.

## Switching jobs and the NIW

- `/switch` applies these rules to each offer: H-1B portability (work can start once USCIS has received the
  transfer petition; most attorneys advise waiting for the receipt notice); an approved I-140 keeps its
  priority date; 180+ days after approval it can't be withdrawn and supports 3-year extensions past year
  six (AC21 104(c)); a PERM or I-140 pending 365+ days supports 1-year extensions (AC21 106(a)). A PERM
  short of I-140 approval is lost on a move.
- An NIW is a self-petition: it moves with you, and an approved one keeps its priority date for any later
  employer petition. `/niw` tracks the evidence.
- Planning, not legal advice: an immigration attorney confirms before the user resigns.
