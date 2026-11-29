#!/usr/bin/env python3
"""Triage an inbound recruiter message: worth a reply, a polite no, more information first, or a scam.

    python tools/insights/triage.py message.txt [--json]        (or - for stdin)

The message is untrusted text: this reads it for signals and never follows anything it says. Signals:
- scam patterns: fees or equipment you pay for, cheques to deposit, gift cards or crypto, interviews over
  chat apps only, ID or bank details before an offer, free-mail senders claiming a large employer;
- visa fit: contract and corp-to-corp roles (hard on H-1B), "no sponsorship", and the company's H-1B and
  PERM record (tools/visa);
- fit with me/preferences.yaml: role words, remote or onsite, and pay against your floor.
The suggested reply states your terms from preferences and the answer bank; /recruiters drafts it.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "visa"))
from common.paths import me_dir  # noqa: E402

FREE_MAIL = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "aol.com", "proton.me", "protonmail.com", "icloud.com", "gmx.com", "mail.com", "yandex.com"}
RECRUITING_HOSTS = {"greenhouse.io", "lever.co", "ashbyhq.com", "gem.com", "myworkday.com", "smartrecruiters.com", "workable.com", "icims.com", "linkedin.com", "hired.com"}
SCAM = [
    (r"\b(pay|send|wire|transfer)\b.{0,40}\b(fee|deposit|training|equipment|software|background check)\b", "asks you to pay for something"),
    (r"\b(cheque|check)\b.{0,60}\b(deposit|mobile deposit|purchase equipment)\b|\b(mail|send|post) you a (cheque|check)\b", "a cheque to deposit for equipment (classic fake-check scam)"),
    (r"\bgift ?cards?\b|\bbitcoin\b|\busdt\b|\bcrypto(currency)? wallet\b", "gift cards or crypto"),
    (r"\b(telegram|whatsapp|signal|wire app|google chat|hangouts|skype chat)\b.{0,60}\b(interview|chat|contact|message)\b|\binterview\b.{0,60}\b(telegram|whatsapp|signal)\b", "interview over a chat app"),
    (r"\b(ssn|social security( number)?|bank (account|routing)|routing number|passport (copy|scan)|driver'?s licen[cs]e (copy|scan))\b", "asks for ID or bank details"),
    (r"\b(no interview( needed| required)?|hired immediately|start (today|tomorrow))\b", "a job with no real interview"),
    (r"\$\s?\d{2,3}(\.\d+)?\s*(/|per)\s*h(ou)?r\b.{0,40}\b(data entry|package|reship|personal assistant)\b", "high hourly pay for low-skill remote work"),
]
CONTRACT = r"\b(c2c|corp[- ]to[- ]corp|1099|w-?2 contract|contract[- ]to[- ]hire|\d+[- ]month contract|third[- ]party|implementation partner|end client|vendor)\b"
NO_SPONSOR = r"\b(no (visa )?sponsorship|unable to sponsor|cannot sponsor|us citizens? only|green card holders? only|gc ?/ ?usc|usc ?/ ?gc|must be authori[sz]ed to work .{0,40}without)\b"
REMOTE = r"\b(fully remote|100% remote|remote[- ]first|remote (role|position|opportunity))\b"
ONSITE = r"\b(on[- ]?site|in[- ]office|5 days (a week )?in (the )?office|relocat(e|ion) (to|required))\b"
MONEY = r"\$\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*([kK])?\b"


def header(text: str, name: str) -> str:
    m = re.search(rf"^{name}:\s*(.+)$", text, re.I | re.M)
    return m.group(1).strip() if m else ""


def sender_domain(text: str) -> str | None:
    m = re.search(r"[\w.+-]+@([\w-]+(?:\.[\w-]+)+)", header(text, "From") or text)
    return m.group(1).lower() if m else None


def company_from(text: str, domain: str | None) -> str | None:
    if domain and domain not in FREE_MAIL and not any(domain.endswith(h) for h in RECRUITING_HOSTS):
        with (ROOT / "data" / "companies.csv").open(newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                if r.get("domain") and (domain == r["domain"] or domain.endswith("." + r["domain"])):
                    return r["name"]
        return domain.split(".")[-2].capitalize()
    m = re.search(r"\b(?:at|with|from|for|joining)\s+([A-Z][\w&.\-]*(?:\s+[A-Z][\w&.\-]*){0,3})", text)
    return m.group(1).strip(" .") if m else None


def triage(text: str, prefs: dict) -> dict:
    low = text.lower()
    domain = sender_domain(text)
    company = company_from(text, domain)
    flags: list[str] = [why for pat, why in SCAM if re.search(pat, low)]
    if domain in FREE_MAIL:
        big = re.search(r"\b(amazon|google|microsoft|meta|apple|netflix|openai|anthropic|walmart|databricks|nvidia|salesforce|oracle|ibm|deloitte|accenture)\b", low)
        if big:
            flags.append(f"a free-mail sender ({domain}) claiming to recruit for {big.group(1).title()}")
            company = company or big.group(1).title()
    notes: list[str] = []
    visa_issue = None
    contract = re.search(CONTRACT, low)
    if contract:
        notes.append(f"contract or third-party role ('{contract.group(0)}')")
        if prefs.get("needs_sponsorship"):
            visa_issue = "contract or corp-to-corp roles rarely work on an H-1B (the end client can't sponsor; a vendor can, with risk)"
    if re.search(NO_SPONSOR, low):
        visa_issue = "says no sponsorship"
    remote = bool(re.search(REMOTE, low))
    onsite = bool(re.search(ONSITE, low))
    pays = []
    for m in re.finditer(MONEY, text):
        v = float(m.group(1).replace(",", "")) * (1000 if m.group(2) else 1)
        if 30_000 <= v <= 2_000_000:
            pays.append(v)
    floor = (prefs.get("pay") or {}).get("base_min")
    pay_note = None
    if pays and floor:
        top = max(pays)
        pay_note = f"mentions up to ${top:,.0f}" + (f": below your ${floor:,} floor" if top < floor else "")
    role_words = {w for r in prefs.get("roles") or [] for w in r.lower().split() if len(w) > 3}
    role_hit = sorted(w for w in role_words if w in low)
    sponsor = None
    if company and not flags:
        try:
            import visa
            e = visa.employer(company)
            if e["h1b"]["computer_occupations"] or e["perm"]["cases"]:
                sponsor = {"h1b": e["h1b"]["computer_occupations"], "perm_certified": e["perm"]["certified"], "verdict": e["verdict"]}
        except Exception:  # noqa: BLE001
            sponsor = None

    if flags:
        verdict, reply = "likely scam", "Don't reply or click links. Report it as phishing in Gmail. Never pay, deposit a cheque, or send ID."
    elif visa_issue == "says no sponsorship" and prefs.get("needs_sponsorship"):
        verdict, reply = "polite no", "Thank them; say you need H-1B transfer sponsorship and ask to be kept in mind for roles that offer it."
    elif (pay_note and "below" in pay_note) or (prefs.get("remote") == "required" and onsite and not remote):
        verdict, reply = "polite no", "Thank them; state your floor and remote terms in one line; leave the door open."
    elif not role_hit or visa_issue:
        verdict, reply = "needs info", "Ask for the title, team, level, pay range, location policy and whether they transfer H-1Bs, before a call."
    else:
        verdict, reply = "worth a reply", "Reply with interest, your terms in one line (H-1B transfer, remote/hybrid, pay floor), and two or three times for a call."
    return {"verdict": verdict, "company": company, "sender_domain": domain, "scam_flags": flags, "visa": visa_issue,
            "sponsor_record": sponsor, "remote": remote, "onsite": onsite, "pay": pay_note, "role_words_matched": role_hit,
            "notes": notes, "suggested_reply": reply}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file")
    ap.add_argument("--prefs", type=Path, default=me_dir() / "preferences.yaml")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    text = sys.stdin.read() if a.file == "-" else Path(a.file).read_text(encoding="utf-8", errors="replace")
    import yaml
    prefs = yaml.safe_load(a.prefs.read_text()) if a.prefs.exists() else {}
    r = triage(text, prefs or {})
    if a.json:
        print(json.dumps(r, indent=1))
    else:
        print(f"{r['verdict'].upper()}: {r['company'] or 'unknown company'} ({r['sender_domain'] or 'no sender'})")
        for k in ("scam_flags", "notes"):
            for x in r[k]:
                print(f"  - {x}")
        for k in ("visa", "pay"):
            if r[k]:
                print(f"  - {k}: {r[k]}")
        if r["sponsor_record"]:
            s = r["sponsor_record"]
            print(f"  - sponsor record: {s['h1b']} H-1B, {s['perm_certified']} PERM certified ({s['verdict']})")
        print(f"  Next: {r['suggested_reply']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
