#!/usr/bin/env python3
"""Job-switch planner for H-1B holders: what each offer does to your green card, your H-1B clock and your
money, and the best date to resign.

    python tools/visa/switch.py [--offer "Example AI"] [--today 2026-12-13] [--json]

Reads me/immigration.yaml (H-1B dates, PERM/I-140/NIW status), me/offers.yaml (`current:` vesting, bonus,
notice; each offer's start date, deadline and green-card policy). Planning, not legal advice: confirm every
date with an immigration attorney before you resign.

Rules it applies (US, as of 2026):
- H-1B portability: you can start at the new employer once USCIS has *received* the transfer petition. An
  LCA takes about 7 business days first; receipt notices take a few days.
- An approved I-140 keeps its priority date after you leave (unless revoked for fraud or error). Once it has
  been approved 180+ days it also can't be withdrawn, and it supports 3-year H-1B extensions past year six
  (AC21 104(c)) with any employer.
- A PERM or I-140 filed 365+ days before your six-year limit supports 1-year extensions (AC21 106(a)).
- A PERM that isn't at I-140 approval is lost when you leave; the new employer starts again.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date, timedelta
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common.paths import me_dir  # noqa: E402

# Rough PERM stage lengths in months. Edit under `perm_timing:` in me/immigration.yaml as DOL speeds change.
PERM_TIMING = {"pwd": 4, "recruitment": 3, "dol_review": 11, "i140_premium": 0.5}
QUESTIONS = [
    "When does PERM start for new hires: day one, or after a waiting period? Is that in writing?",
    "Do you file the I-140 with premium processing?",
    "Who pays H-1B transfer and green-card fees (and is any of it clawed back if I leave)?",
    "Will you file the H-1B transfer with premium processing, and how soon after I sign?",
    "Which green-card category (EB-2 or EB-3) do you file this role under?",
    "Has the company had layoffs in the last 12 months? (They can force a PERM restart.)",
]


def _d(x) -> date | None:
    if isinstance(x, date):
        return x
    try:
        return date.fromisoformat(str(x)[:10]) if x else None
    except ValueError:
        return None


def add_business_days(d: date, n: int) -> date:
    while n > 0:
        d += timedelta(days=1)
        if d.weekday() < 5:
            n -= 1
    return d


def add_months(d: date, m: float) -> date:
    return d + timedelta(days=round(m * 30.44))


def h1b_max_out(h: dict) -> date | None:
    start = _d(h.get("first_start"))
    if not start:
        return None
    try:
        end = start.replace(year=start.year + 6)
    except ValueError:  # 29 Feb
        end = start.replace(year=start.year + 6, day=28)
    return end + timedelta(days=int(h.get("days_outside_us_recapturable") or 0))


def i140_state(im: dict, today: date) -> dict:
    """The best I-140 you hold now (employer or NIW): approved date, priority date, and what it protects."""
    gc, niw = im.get("green_card") or {}, im.get("niw") or {}
    best = None
    for src, approved, pd in (("employer", _d(gc.get("i140_approved")), _d(gc.get("priority_date"))),
                              ("NIW", _d(niw.get("approved_on")), _d(niw.get("priority_date")))):
        if approved and approved <= today and (best is None or (pd or approved) < (best["priority_date"] or best["approved"])):
            best = {"source": src, "approved": approved, "priority_date": pd}
    pending = []
    if gc.get("i140_filed") and not gc.get("i140_approved"):
        pending.append(("employer I-140", _d(gc.get("i140_filed"))))
    if niw.get("filed_on") and not niw.get("approved_on"):
        pending.append(("NIW I-140", _d(niw.get("filed_on"))))
    return {"approved": best, "pending": [(n, d) for n, d in pending if d]}


def money_lost(current: dict, leave: date) -> tuple[float, list[str]]:
    """Unvested equity and bonuses you'd forfeit by leaving on `leave`, plus sign-on clawbacks still running."""
    lost, why = 0.0, []
    for ev in current.get("vesting_events") or []:
        d = _d(ev.get("date"))
        if d and d > leave:
            lost += float(ev.get("value") or 0)
            why.append(f"vest on {d} (${float(ev.get('value') or 0):,.0f})")
    for ev in current.get("bonus_events") or []:
        d = _d(ev.get("date"))
        if d and d > leave and ev.get("needs_employment_on_date", True):
            lost += float(ev.get("value") or 0)
            why.append(f"bonus paid {d} (${float(ev.get('value') or 0):,.0f})")
    for c in current.get("clawbacks") or []:
        until = _d(c.get("until"))
        if until and until > leave:
            lost += float(c.get("amount") or 0)
            why.append(f"repay ${float(c.get('amount') or 0):,.0f} ({c.get('what', 'clawback')} until {until})")
    return lost, why


def next_money_date(current: dict, after: date, before: date) -> tuple[date, float] | None:
    """The next vest or bonus between two dates, and what waiting for it keeps."""
    events = [(_d(e.get("date")), float(e.get("value") or 0)) for e in (current.get("vesting_events") or []) + (current.get("bonus_events") or [])]
    events = sorted((d, v) for d, v in events if d and after < d <= before)
    return events[0] if events else None


def plan_offer(offer: dict, im: dict, current: dict, today: date, timing: dict) -> dict:
    h = im.get("h1b") or {}
    max_out = h1b_max_out(h)
    gc = i140_state(im, today)
    notes, risks = [], []
    # H-1B transfer: LCA (~7 business days), file, receipt (~5 days); portability lets you start on receipt.
    accept = _d(offer.get("accepted_on")) or today
    lca = add_business_days(accept, 7)
    receipt = lca + timedelta(days=5)
    earliest_start = max(receipt, _d(offer.get("start_date")) or receipt)
    notice_weeks = int(current.get("notice_weeks") or 2)
    start = _d(offer.get("start_date")) or earliest_start
    resign_by = start - timedelta(weeks=notice_weeks)
    if resign_by < today:
        resign_by = today
    notes.append(f"H-1B transfer: LCA about {lca}, receipt about {receipt}. Most attorneys advise waiting for the receipt notice before starting.")
    # Green card after the switch.
    perm = offer.get("perm") or {}
    wait = float(perm.get("starts_after_months", 0) or 0)
    perm_start = add_months(start, wait)
    perm_filed = add_months(perm_start, timing["pwd"] + timing["recruitment"])
    i140_new = add_months(perm_filed, timing["dol_review"] + timing["i140_premium"])
    if gc["approved"]:
        a = gc["approved"]
        days_approved = (resign_by - a["approved"]).days
        notes.append(f"Your {a['source']} I-140 (approved {a['approved']}) keeps its priority date{(' ' + str(a['priority_date'])) if a['priority_date'] else ''} when you leave.")
        if a["source"] == "employer" and days_approved < 180:
            risks.append(f"Your employer I-140 will have been approved only {days_approved} days when you resign; after 180 days it can't be withdrawn. Waiting until {a['approved'] + timedelta(days=180)} removes that risk.")
        notes.append("It also supports 3-year H-1B extensions past year six with any employer (AC21 104(c)).")
    else:
        lost_stage = (im.get("green_card") or {}).get("perm_stage") or ("filed" if (im.get("green_card") or {}).get("perm_filed") else "not started")
        if lost_stage not in ("", "not started", None):
            risks.append(f"Your current PERM ({lost_stage}) is lost when you leave: no I-140 is approved yet.")
        notes.append(f"New PERM: starts about {perm_start} ({'day one' if not wait else f'{wait:g} months after you join'}), filed about {perm_filed}, I-140 about {i140_new} at today's rough speeds.")
    if max_out:
        need_filed = max_out - timedelta(days=365)
        if need_filed >= today:
            notes.append(f"Six-year H-1B limit about {max_out}. A PERM filed by {need_filed} keeps 1-year extensions open.")
        else:
            notes.append(f"Six-year H-1B limit about {max_out}. The date for a PERM to support 1-year extensions ({need_filed}) has passed unless one is "
                         "already pending; staying past the limit then needs an approved I-140 by then, or recaptured time abroad.")
        if not gc["approved"] and perm_filed > need_filed:
            short = (perm_filed - need_filed).days
            pending = [n for n, d in gc["pending"] if d and (max_out - d).days >= 365]
            if pending:
                notes.append(f"Your pending {pending[0]} will have been pending 365+ days by the limit, which supports 1-year extensions.")
            else:
                risks.append(f"At this pace the new PERM is filed {short} days too late for 1-year extensions before {max_out}. Ask for a day-one PERM start, or get an NIW filed early.")
    for n, d in gc["pending"]:
        notes.append(f"{n} filed {d} is still pending: it moves with you only if it's an NIW (self-petition).")
    # Money.
    lost, why = money_lost(current, resign_by)
    better = next_money_date(current, resign_by, resign_by + timedelta(days=75))
    rec = resign_by
    if better:
        d, v = better
        later_start = d + timedelta(weeks=notice_weeks, days=1)
        dl = _d(offer.get("latest_start"))
        if not dl or later_start <= dl:
            rec = d + timedelta(days=1)
            notes.append(f"If {offer.get('company')} can push your start to about {later_start}, resigning on {rec} keeps ${v:,.0f} ({'vest' if any(_d(e.get('date')) == d for e in current.get('vesting_events') or []) else 'bonus'} on {d}).")
    asks = list(QUESTIONS)
    if not perm.get("starts_after_months") and perm.get("starts_after_months") != 0:
        asks.insert(0, "PERM start timing is unknown for this offer: ask first.")
    return {"company": offer.get("company"), "title": offer.get("title"), "start": str(start), "resign_by": str(resign_by), "recommended_resign": str(rec),
            "forfeit_if_resign_by": round(lost), "forfeit_items": why, "deadline": str(_d(offer.get("deadline")) or ""),
            "notes": notes, "risks": risks, "ask_in_writing": asks}


def plan_stay(im: dict, today: date, timing: dict) -> dict:
    """The baseline: stay, and let the current employer's PERM run."""
    gc = im.get("green_card") or {}
    start = _d(gc.get("perm_start")) or _d(gc.get("perm_filed"))
    out = {"perm_start": str(start or ""), "notes": []}
    if gc.get("i140_approved"):
        out["notes"].append(f"Employer I-140 approved {gc['i140_approved']}.")
    elif start:
        filed = _d(gc.get("perm_filed")) or add_months(start, timing["pwd"] + timing["recruitment"])
        i140 = add_months(filed, timing["dol_review"] + timing["i140_premium"])
        out["notes"].append(f"Staying: PERM filed about {filed}, I-140 about {i140}. Leaving before then loses it.")
        out["i140_estimate"] = str(i140)
    max_out = h1b_max_out(im.get("h1b") or {})
    if max_out:
        out["h1b_max_out"] = str(max_out)
    return out


def build(me: Path, today: date, only: str | None = None) -> dict:
    im = yaml.safe_load((me / "immigration.yaml").read_text()) if (me / "immigration.yaml").exists() else {}
    off = yaml.safe_load((me / "offers.yaml").read_text()) if (me / "offers.yaml").exists() else {}
    im, off = im or {}, off or {}
    timing = {**PERM_TIMING, **(im.get("perm_timing") or {})}
    current = off.get("current") or {}
    offers = [o for o in off.get("offers") or [] if (o.get("status") or "open") in ("open", "accepted")
              and (not only or (o.get("company") or "").lower() == only.lower())]
    return {"today": str(today), "timing_months": timing, "stay": plan_stay(im, today, timing),
            "offers": [plan_offer(o, im, current, today, timing) for o in offers],
            "missing": [k for k, v in (("h1b.first_start", (im.get("h1b") or {}).get("first_start")),
                                       ("current.notice_weeks", current.get("notice_weeks")),
                                       ("current.vesting_events", current.get("vesting_events"))) if not v]}


def markdown(p: dict) -> str:
    out = ["Planning, not legal advice: confirm with an immigration attorney before you resign.", ""]
    s = p["stay"]
    if s.get("notes") or s.get("h1b_max_out"):
        out.append("**If you stay:** " + " ".join(s.get("notes") or []) + (f" Six-year limit about {s['h1b_max_out']}." if s.get("h1b_max_out") else ""))
    for o in p["offers"]:
        out += ["", f"**{o['company']}** — {o.get('title') or ''}", f"- Start {o['start']}; resign by {o['resign_by']}" + (f"; or {o['recommended_resign']} if the start can move (see below)" if o['recommended_resign'] != o['resign_by'] else "")
                + (f"; offer deadline {o['deadline']}" if o["deadline"] else "")]
        if o["forfeit_if_resign_by"]:
            out.append(f"- Resigning by {o['resign_by']} forfeits about ${o['forfeit_if_resign_by']:,}: " + "; ".join(o["forfeit_items"]))
        out += [f"- {n}" for n in o["notes"]] + [f"- Risk: {r}" for r in o["risks"]]
        out.append("- Get in writing: " + " · ".join(o["ask_in_writing"][:4]))
    if p["missing"]:
        out += ["", "Missing (estimates are rougher without them): " + ", ".join(p["missing"])]
    return "\n".join(out)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    ap.add_argument("--offer")
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    p = build(a.me, _d(a.today) or date.today(), a.offer)
    print(json.dumps(p, indent=1, default=str) if a.json else markdown(p))
    return 0


if __name__ == "__main__":
    sys.exit(main())
