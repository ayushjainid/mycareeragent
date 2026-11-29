#!/usr/bin/env python3
"""The application tracker's local record, and the Google Sheet template built from the same schema.

    python tools/tracker/tracker.py upsert --key acme__ml-engineer --company Acme --role "ML Engineer" \
        --status Applied --url https://... [--field value ...]
    python tools/tracker/tracker.py get acme__ml-engineer
    python tools/tracker/tracker.py list [--status Applied] [--json]
    python tools/tracker/tracker.py due [--days 0]          follow-ups due (Next action date <= today + days)
    python tools/tracker/tracker.py stale [--days 14]       Applied with no contact for N days
    python tools/tracker/tracker.py row acme__ml-engineer   one row as a JSON array in sheet column order
    python tools/tracker/tracker.py events                  status changes, oldest first (me/state/events.csv)
    python tools/tracker/tracker.py template out.xlsx       the Google Sheet template (upload once via Drive)

Every status change is also appended to me/state/events.csv (date, key, from, to), which the offer-timing
planner and the rejection review learn from. Pass --on YYYY-MM-DD to date a change that happened earlier.

me/state/applications.csv is the record of truth on this machine. The Google Sheet mirrors it: /tracker
writes each changed row into the sheet with the Sheets connector, matched on the Key column.
Statuses are a fixed list (STATUSES) so the sheet's dropdowns, colours and dashboard stay in step.
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import date, timedelta
from pathlib import Path

COLUMNS = [
    # (header, width, kind)
    ("Key", 28, "text"),
    ("Company", 22, "text"),
    ("Role", 34, "text"),
    ("Location", 20, "text"),
    ("Country", 9, "text"),
    ("Remote", 10, "text"),
    ("Status", 16, "status"),
    ("Fit", 6, "int"),
    ("Applied on", 12, "date"),
    ("Last contact", 12, "date"),
    ("Next action", 30, "text"),
    ("Next action date", 14, "date"),
    ("Contact", 24, "text"),
    ("Pay range", 18, "text"),
    ("Sponsorship", 14, "text"),
    ("Source", 14, "text"),
    ("Posting URL", 40, "url"),
    ("Folder", 30, "text"),
    ("Notes", 50, "text"),
]
HEADERS = [c[0] for c in COLUMNS]
FIELD = {h.lower().replace(" ", "_"): h for h in HEADERS}  # --next_action_date -> "Next action date"

# Order matters: it is the pipeline order on the dashboard.
STATUSES = [
    ("Shortlisted", "E8EEF7", "1F3A5F"),
    ("Drafting", "EDE7F6", "4527A0"),
    ("Applied", "E3F2FD", "0D47A1"),
    ("Recruiter screen", "E0F7FA", "006064"),
    ("Interviewing", "FFF8E1", "8D6E00"),
    ("Offer", "E8F5E9", "1B5E20"),
    ("Accepted", "C8E6C9", "1B5E20"),
    ("Rejected", "FCE4EC", "880E4F"),
    ("Withdrawn", "F1F1F1", "555555"),
    ("No response", "F5F5F5", "777777"),
]
STATUS_NAMES = [s[0] for s in STATUSES]
ACTIVE = {"Applied", "Recruiter screen", "Interviewing", "Offer"}
RESPONDED = {"Recruiter screen", "Interviewing", "Offer", "Accepted", "Rejected"}

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common.paths import me_dir  # noqa: E402

DEFAULT_PATH = me_dir() / "state" / "applications.csv"


# ------------------------------------------------------------------ local record

def read(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def write(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=HEADERS, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({h: safe_cell(r.get(h, "")) for h in HEADERS})
    tmp.replace(path)


def safe_cell(v) -> str:
    """Keep text from turning into a formula when the CSV or sheet is opened (CSV injection)."""
    s = "" if v is None else str(v)
    return "'" + s if s[:1] in ("=", "+", "-", "@") and not _is_number(s) else s


def _is_number(s: str) -> bool:
    try:
        float(s)
        return True
    except ValueError:
        return False


EVENT_FIELDS = ["date", "key", "company", "role", "from", "to"]


def events_path(path: Path) -> Path:
    return path.with_name("events.csv")


def read_events(path: Path) -> list[dict]:
    """Status changes, oldest first: what /plan, timing and rejection learning are built on."""
    ep = events_path(path)
    if not ep.exists():
        return []
    with ep.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _log_event(path: Path, row: dict, old: str, new: str, on: str) -> None:
    ep = events_path(path)
    first = not ep.exists()
    with ep.open("a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=EVENT_FIELDS)
        if first:
            w.writeheader()
        w.writerow({"date": on, "key": row["Key"], "company": safe_cell(row.get("Company", "")), "role": safe_cell(row.get("Role", "")),
                    "from": old, "to": new})


def upsert(path: Path, key: str, fields: dict, on: str | None = None) -> dict:
    """Insert or update one application. `on` (YYYY-MM-DD) dates a status change that happened earlier."""
    if "Status" in fields and fields["Status"] and fields["Status"] not in STATUS_NAMES:
        sys.exit(f"unknown status {fields['Status']!r}; use one of: {', '.join(STATUS_NAMES)}")
    when = on or date.today().isoformat()
    rows = read(path)
    row = next((r for r in rows if r.get("Key") == key), None)
    if row is None:
        row = {h: "" for h in HEADERS}
        row["Key"] = key
        rows.append(row)
    old = row.get("Status", "")
    for k, v in fields.items():
        if v is not None:
            row[k] = v
    if fields.get("Status") == "Applied" and not row.get("Applied on"):
        row["Applied on"] = when
    # A reply from the company is contact: keep Last contact in step unless the caller set it.
    if fields.get("Status") in RESPONDED and fields["Status"] != old and not fields.get("Last contact"):
        if not row.get("Last contact") or row["Last contact"] < when:
            row["Last contact"] = when
    write(path, rows)
    if fields.get("Status") and fields["Status"] != old:
        _log_event(path, row, old, fields["Status"], when)
    return row


def _d(s: str) -> date | None:
    try:
        return date.fromisoformat(s[:10]) if s else None
    except ValueError:
        return None


# ------------------------------------------------------------------ sheet template

def template(out: Path) -> Path:
    try:
        from openpyxl import Workbook
        from openpyxl.formatting.rule import CellIsRule, FormulaRule
        from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
        from openpyxl.utils import get_column_letter as L
        from openpyxl.worksheet.datavalidation import DataValidation
    except ImportError:
        sys.exit("openpyxl is not installed: pip install openpyxl")

    font = "Arial"
    ink, muted, accent = "1F2933", "616E7C", "1F4E79"
    head_fill = PatternFill("solid", fgColor=accent)
    head_font = Font(name=font, bold=True, color="FFFFFF", size=10)
    body = Font(name=font, size=10, color=ink)
    thin = Side(style="thin", color="D9DEE3")
    n = len(HEADERS)
    last = L(n)
    col = {h: L(i + 1) for i, h in enumerate(HEADERS)}

    wb = Workbook()

    # Applications ---------------------------------------------------------
    ws = wb.active
    ws.title = "Applications"
    ws.append(HEADERS)
    for i, (h, width, _) in enumerate(COLUMNS, start=1):
        c = ws.cell(row=1, column=i)
        c.fill, c.font = head_fill, head_font
        c.alignment = Alignment(vertical="center")
        ws.column_dimensions[L(i)].width = width
    ws.row_dimensions[1].height = 22
    ws.freeze_panes = "D2"
    ws.auto_filter.ref = f"A1:{last}1000"
    for r in range(2, 1001):
        for i, (_, _, kind) in enumerate(COLUMNS, start=1):
            c = ws.cell(row=r, column=i)
            c.font = body
            c.border = Border(bottom=thin)
            if kind == "date":
                c.number_format = "yyyy-mm-dd"
            elif kind == "int":
                c.number_format = "0"
                c.alignment = Alignment(horizontal="center")

    dv = DataValidation(type="list", formula1="=Lists!$A$2:$A$%d" % (len(STATUSES) + 1), allow_blank=True)
    dv.error, dv.errorTitle = "Pick a status from the list (Lists tab).", "Status"
    ws.add_data_validation(dv)
    dv.add(f"{col['Status']}2:{col['Status']}1000")

    for name, bg, fg in STATUSES:
        ws.conditional_formatting.add(
            f"{col['Status']}2:{col['Status']}1000",
            CellIsRule(operator="equal", formula=[f'"{name}"'], fill=PatternFill("solid", fgColor=bg),
                       font=Font(name=font, bold=True, color=fg)))
    # Fit: green 75+, amber 60-74, grey under 60
    rng = f"{col['Fit']}2:{col['Fit']}1000"
    ws.conditional_formatting.add(rng, CellIsRule(operator="greaterThanOrEqual", formula=["75"],
                                  fill=PatternFill("solid", fgColor="E8F5E9"), font=Font(name=font, bold=True, color="1B5E20")))
    ws.conditional_formatting.add(rng, CellIsRule(operator="between", formula=["60", "74"],
                                  fill=PatternFill("solid", fgColor="FFF8E1"), font=Font(name=font, color="8D6E00")))
    # Overdue next action: red date when the date has passed and the application is still open
    nd, st = col["Next action date"], col["Status"]
    ws.conditional_formatting.add(
        f"{nd}2:{nd}1000",
        FormulaRule(formula=[f'AND(${nd}2<>"",${nd}2<TODAY(),OR(${st}2="Applied",${st}2="Recruiter screen",${st}2="Interviewing",${st}2="Offer",${st}2="Shortlisted",${st}2="Drafting"))'],
                    font=Font(name=font, bold=True, color="B71C1C"), fill=PatternFill("solid", fgColor="FDECEA")))
    # Banding that extends to new rows
    ws.conditional_formatting.add(f"A2:{last}1000", FormulaRule(formula=["AND($A2<>\"\",MOD(ROW(),2)=0)"],
                                  fill=PatternFill("solid", fgColor="F7F9FB")))

    # Dashboard ------------------------------------------------------------
    db = wb.create_sheet("Dashboard", 0)
    db.sheet_view.showGridLines = False
    db.column_dimensions["A"].width = 2
    db.column_dimensions["B"].width = 26
    db.column_dimensions["C"].width = 12
    db.column_dimensions["D"].width = 4
    db.column_dimensions["E"].width = 30
    db.column_dimensions["F"].width = 12
    title = db["B2"]
    title.value = "Job search"
    title.font = Font(name=font, size=20, bold=True, color=accent)
    db["B3"].value = "Counts update from the Applications tab. Statuses come from the Lists tab."
    db["B3"].font = Font(name=font, size=9, color=muted)

    def label(cell, text, bold=False):
        db[cell].value = text
        db[cell].font = Font(name=font, size=10, bold=bold, color=ink)

    def section(cell, text):
        db[cell].value = text.upper()
        db[cell].font = Font(name=font, size=9, bold=True, color=accent)
        db[cell].border = Border(bottom=Side(style="medium", color=accent))

    A = "Applications!"
    S = f"{A}${st}$2:${st}$1000"
    AP = f"{A}${col['Applied on']}$2:${col['Applied on']}$1000"
    section("B5", "Pipeline")
    db["C5"].border = Border(bottom=Side(style="medium", color=accent))
    for i, (name, bg, fg) in enumerate(STATUSES):
        r = 6 + i
        db[f"B{r}"].value = f"=Lists!A{i + 2}"
        db[f"B{r}"].font = Font(name=font, size=10, color=fg, bold=True)
        db[f"B{r}"].fill = PatternFill("solid", fgColor=bg)
        db[f"C{r}"].value = f"=COUNTIF({S},B{r})"
        db[f"C{r}"].font = Font(name=font, size=10, bold=True, color=ink)
        db[f"C{r}"].alignment = Alignment(horizontal="center")
    end = 6 + len(STATUSES) - 1
    label(f"B{end + 1}", "Total tracked", bold=True)
    db[f"C{end + 1}"].value = f"=SUM(C6:C{end})"
    db[f"C{end + 1}"].font = Font(name=font, size=10, bold=True, color=ink)
    db[f"C{end + 1}"].alignment = Alignment(horizontal="center")
    db[f"C{end + 1}"].border = Border(top=Side(style="thin", color=muted))

    section("E5", "This search")
    db["F5"].border = Border(bottom=Side(style="medium", color=accent))
    stats = [
        ("Applications sent", f'=COUNTIF({AP},">0")', "0"),
        ("Sent in the last 7 days", f'=COUNTIFS({AP},">="&(TODAY()-7))', "0"),
        ("Sent in the last 30 days", f'=COUNTIFS({AP},">="&(TODAY()-30))', "0"),
        ("Open (applied to offer)", "=" + "+".join(f'COUNTIF({S},"{s}")' for s in ("Applied", "Recruiter screen", "Interviewing", "Offer")), "0"),
        ("Got a reply", "=" + "+".join(f'COUNTIF({S},"{s}")' for s in sorted(RESPONDED)), "0"),
        ("Reply rate", "=IF(F6=0,0,F10/F6)", "0.0%"),
        ("Reached interview", '=' + "+".join(f'COUNTIF({S},"{s}")' for s in ("Interviewing", "Offer", "Accepted")), "0"),
        ("Interview rate", "=IF(F6=0,0,F12/F6)", "0.0%"),
        ("Follow-ups due today or overdue", f'=COUNTIFS({A}${nd}$2:${nd}$1000,"<="&TODAY(),{S},"<>Rejected",{S},"<>Withdrawn",{S},"<>Accepted",{S},"<>No response")', "0"),
        ("Average fit of applications", f'=IFERROR(AVERAGEIF({AP},">0",{A}${col["Fit"]}$2:${col["Fit"]}$1000),0)', "0"),
    ]
    for i, (text, formula, fmt) in enumerate(stats):
        r = 6 + i
        label(f"E{r}", text)
        c = db[f"F{r}"]
        c.value, c.number_format = formula, fmt
        c.font = Font(name=font, size=10, bold=True, color=ink)
        c.alignment = Alignment(horizontal="center")
    db["F14"].font = Font(name=font, size=10, bold=True, color="B71C1C")

    # Follow-ups (live view) -----------------------------------------------
    fu = wb.create_sheet("Follow-ups", 2)
    fu.sheet_view.showGridLines = False
    fh = ["Next action date", "Company", "Role", "Status", "Next action", "Contact", "Posting URL"]
    fu.append(fh)
    for i, h in enumerate(fh, start=1):
        c = fu.cell(row=1, column=i)
        c.fill, c.font = head_fill, head_font
        fu.column_dimensions[L(i)].width = {c[0]: c[1] for c in COLUMNS}.get(h, 16)
    fu.freeze_panes = "A2"
    src = lambda h: f"{A}{col[h]}2:{col[h]}1000"  # noqa: E731
    pick = "{" + ",".join(src(h) for h in fh) + "}"
    fu["A2"].value = (f'=IFERROR(SORT(FILTER({pick},{src("Next action date")}<>"",'
                      f'{src("Next action date")}<=TODAY()+7,'
                      f'{src("Status")}<>"Rejected",{src("Status")}<>"Withdrawn",{src("Status")}<>"Accepted",{src("Status")}<>"No response"),1,TRUE),"Nothing due in the next 7 days")')
    fu["A2"].number_format = "yyyy-mm-dd"
    for r in range(2, 200):
        for i in range(1, len(fh) + 1):
            fu.cell(row=r, column=i).font = body
        fu.cell(row=r, column=1).number_format = "yyyy-mm-dd"
    fu.conditional_formatting.add("A2:A199", FormulaRule(formula=['AND(ISNUMBER($A2),$A2<TODAY())'],
                                  font=Font(name=font, bold=True, color="B71C1C")))

    # Lists ------------------------------------------------------------------
    ls = wb.create_sheet("Lists")
    ls.append(["Status", "Meaning"])
    meaning = {
        "Shortlisted": "Passed /rank; not started",
        "Drafting": "CV and letter in progress",
        "Applied": "You submitted it",
        "Recruiter screen": "First call booked or done",
        "Interviewing": "Any later round",
        "Offer": "Offer received",
        "Accepted": "You said yes",
        "Rejected": "They said no",
        "Withdrawn": "You stepped out",
        "No response": "No reply after follow-ups",
    }
    for name in STATUS_NAMES:
        ls.append([name, meaning[name]])
    for c in ls[1]:
        c.fill, c.font = head_fill, head_font
    ls.column_dimensions["A"].width = 18
    ls.column_dimensions["B"].width = 34
    for row in ls.iter_rows(min_row=2):
        for c in row:
            c.font = body

    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out)
    return out


# ------------------------------------------------------------------ cli

def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file", default=str(DEFAULT_PATH))
    sub = ap.add_subparsers(dest="cmd", required=True)
    up = sub.add_parser("upsert")
    up.add_argument("--key", required=True)
    up.add_argument("--on", help="date of a status change that happened earlier (YYYY-MM-DD)")
    for f in FIELD:
        if f != "key":
            up.add_argument(f"--{f}")
    g = sub.add_parser("get"); g.add_argument("key")
    r = sub.add_parser("row"); r.add_argument("key")
    li = sub.add_parser("list"); li.add_argument("--status"); li.add_argument("--json", action="store_true")
    du = sub.add_parser("due"); du.add_argument("--days", type=int, default=0)
    stl = sub.add_parser("stale"); stl.add_argument("--days", type=int, default=14)
    t = sub.add_parser("template"); t.add_argument("out")
    sub.add_parser("headers")
    sub.add_parser("events")
    a = ap.parse_args(argv)
    path = Path(a.file)

    if a.cmd == "template":
        print(template(Path(a.out)))
    elif a.cmd == "headers":
        print(json.dumps(HEADERS))
    elif a.cmd == "events":
        for e in read_events(path):
            print(f"{e['date']}  {e['from'] or '(new)':<17} -> {e['to']:<17} {e['company']} — {e['role']}")
    elif a.cmd == "upsert":
        fields = {FIELD[k]: v for k, v in vars(a).items() if k in FIELD and k != "key" and v is not None}
        print(json.dumps(upsert(path, a.key, fields, on=a.on), indent=1))
    elif a.cmd in ("get", "row"):
        row = next((x for x in read(path) if x.get("Key") == a.key), None)
        if row is None:
            sys.exit(f"no row with key {a.key}")
        print(json.dumps([row.get(h, "") for h in HEADERS] if a.cmd == "row" else row, indent=1))
    elif a.cmd == "list":
        rows = [x for x in read(path) if not a.status or x.get("Status") == a.status]
        if a.json:
            print(json.dumps(rows, indent=1))
        else:
            for x in rows:
                print(f"{x['Status']:<17} {x.get('Fit', ''):>3}  {x['Company']} — {x['Role']}  [{x['Key']}]")
    elif a.cmd == "due":
        limit = date.today() + timedelta(days=a.days)
        for x in read(path):
            d = _d(x.get("Next action date", ""))
            if d and d <= limit and x.get("Status") not in ("Rejected", "Withdrawn", "Accepted", "No response"):
                print(f"{d}  {x['Company']} — {x['Role']}: {x.get('Next action', '')}  [{x['Key']}]")
    elif a.cmd == "stale":
        cut = date.today() - timedelta(days=a.days)
        for x in read(path):
            last = _d(x.get("Last contact", "")) or _d(x.get("Applied on", ""))
            if x.get("Status") == "Applied" and last and last <= cut:
                print(f"{last}  {x['Company']} — {x['Role']}  [{x['Key']}]")


if __name__ == "__main__":
    main()
