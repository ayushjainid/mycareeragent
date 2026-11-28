#!/usr/bin/env python3
"""Emit the Google Sheets build for the tracker, from the same schema as tracker.py.

    python tools/tracker/sheet_spec.py > /tmp/tracker-spec.json

Output: {"structure": [...], "values": [{"range": ..., "values": [[...]]}, ...], "format": [...]}
/setup (or /tracker init) creates a blank spreadsheet with the Drive connector, then sends
  1. structure  -> update_spreadsheet   (tab names and ids; the new file's first tab has sheetId 0)
  2. values     -> update_formulas, one call per entry
  3. format     -> update_spreadsheet   (widths, colours, dropdowns, conditional formats, filter)
and verifies with get_values on Dashboard!B5:F17 and Follow-ups!A1:G3.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from tracker import COLUMNS, HEADERS, RESPONDED, STATUSES  # noqa: E402

APPS, DASH, FOLLOW, LISTS = 0, 1, 2, 3
ROWS = 1000
FONT = "Arial"
ACCENT = "1F4E79"
INK = "1F2933"
MUTED = "616E7C"


def rgb(h: str) -> dict:
    h = h.lstrip("#")
    return {"red": round(int(h[0:2], 16) / 255, 3), "green": round(int(h[2:4], 16) / 255, 3), "blue": round(int(h[4:6], 16) / 255, 3)}


def L(i: int) -> str:  # 1-based column number -> letter
    s = ""
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


COL = {h: L(i + 1) for i, h in enumerate(HEADERS)}
IDX = {h: i for i, h in enumerate(HEADERS)}  # 0-based


def grid(sheet, r0, r1, c0, c1):
    g = {"sheetId": sheet, "startRowIndex": r0, "startColumnIndex": c0, "endColumnIndex": c1}
    if r1 is not None:
        g["endRowIndex"] = r1
    return g


def fmt(range_, fields, **cell):
    return {"repeatCell": {"range": range_, "cell": {"userEnteredFormat": cell}, "fields": fields}}


def text(fg=INK, bold=False, size=10, italic=False):
    return {"fontFamily": FONT, "fontSize": size, "bold": bold, "italic": italic, "foregroundColor": rgb(fg)}


def build() -> dict:
    structure = [
        {"updateSheetProperties": {"properties": {"sheetId": APPS, "title": "Applications", "index": 1,
                                                  "gridProperties": {"rowCount": ROWS, "columnCount": len(HEADERS),
                                                                     "frozenRowCount": 1, "frozenColumnCount": 3}},
                                   "fields": "title,index,gridProperties.rowCount,gridProperties.columnCount,gridProperties.frozenRowCount,gridProperties.frozenColumnCount"}},
        {"addSheet": {"properties": {"sheetId": DASH, "title": "Dashboard", "index": 0,
                                     "gridProperties": {"rowCount": 40, "columnCount": 8, "hideGridlines": True}}}},
        {"addSheet": {"properties": {"sheetId": FOLLOW, "title": "Follow-ups", "index": 2,
                                     "gridProperties": {"rowCount": 300, "columnCount": 7, "frozenRowCount": 1, "hideGridlines": True}}}},
        {"addSheet": {"properties": {"sheetId": LISTS, "title": "Lists", "index": 3,
                                     "gridProperties": {"rowCount": 30, "columnCount": 2, "frozenRowCount": 1}}}},
    ]

    A = "Applications!"
    st, ap, nd, fit = COL["Status"], COL["Applied on"], COL["Next action date"], COL["Fit"]
    S = f"{A}${st}$2:${st}"
    AP = f"{A}${ap}$2:${ap}"
    ND = f"{A}${nd}$2:${nd}"
    closed = ("Rejected", "Withdrawn", "Accepted", "No response")
    count = lambda names: "+".join(f'COUNTIF({S},"{n}")' for n in names)  # noqa: E731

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
    n_st = len(STATUSES)
    end = 6 + n_st - 1  # last pipeline row on the dashboard

    dash = [[None] * 5 for _ in range(end + 1 - 1)]  # rows 2..end+1 -> B..F
    dash_vals = {
        "B2": "Job search",
        "B3": "Everything here is calculated from the Applications tab. Edit statuses there.",
        "B5": "PIPELINE", "C5": "Count", "E5": "THIS SEARCH", "F5": "",
    }
    for i, (name, _, _) in enumerate(STATUSES):
        dash_vals[f"B{6 + i}"] = f"=Lists!A{i + 2}"
        dash_vals[f"C{6 + i}"] = f"=COUNTIF({S},B{6 + i})"
    dash_vals[f"B{end + 1}"] = "Total tracked"
    dash_vals[f"C{end + 1}"] = f"=SUM(C6:C{end})"
    stats = [
        ("Applications sent", f'=COUNTIF({AP},">0")'),
        ("Sent in the last 7 days", f'=COUNTIF({AP},">="&(TODAY()-7))'),
        ("Sent in the last 30 days", f'=COUNTIF({AP},">="&(TODAY()-30))'),
        ("Open, applied to offer", "=" + count(("Applied", "Recruiter screen", "Interviewing", "Offer"))),
        ("Got a reply", "=" + count(sorted(RESPONDED))),
        ("Reply rate", "=IF(F6=0,0,F10/F6)"),
        ("Reached interview", "=" + count(("Interviewing", "Offer", "Accepted"))),
        ("Interview rate", "=IF(F6=0,0,F12/F6)"),
        ("Follow-ups due now", f'=COUNTIFS({ND},"<="&TODAY(),' + ",".join(f'{S},"<>{c}"' for c in closed) + ")"),
        ("Average fit, applied", f'=IFERROR(AVERAGEIF({AP},">0",{A}${fit}$2:${fit}),0)'),
    ]
    for i, (label, f) in enumerate(stats):
        dash_vals[f"E{6 + i}"] = label
        dash_vals[f"F{6 + i}"] = f
    rows_needed = max(end + 1, 6 + len(stats) - 1)
    dash = [[dash_vals.get(f"{c}{r}") for c in "BCDEF"] for r in range(2, rows_needed + 1)]

    fh = ["Next action date", "Company", "Role", "Status", "Next action", "Contact", "Posting URL"]
    rng = lambda h: f"{A}{COL[h]}2:{COL[h]}"  # noqa: E731
    pick = "{" + ",".join(rng(h) for h in fh) + "}"
    cond = [f'{rng("Next action date")}<>""', f'{rng("Next action date")}<=TODAY()+7'] + [f'{rng("Status")}<>"{c}"' for c in closed]
    follow_formula = f'=IFERROR(SORT(FILTER({pick},{",".join(cond)}),1,TRUE),"Nothing due in the next 7 days")'

    values = [
        {"range": f"Applications!A1:{L(len(HEADERS))}1", "values": [HEADERS]},
        {"range": f"Lists!A1:B{n_st + 1}", "values": [["Status", "Meaning"]] + [[n, meaning[n]] for n, _, _ in STATUSES]},
        {"range": f"Dashboard!B2:F{rows_needed}", "values": dash},
        {"range": "'Follow-ups'!A1:G2", "values": [fh, [follow_formula] + [None] * 6]},
    ]

    f: list[dict] = []
    head = dict(backgroundColor=rgb(ACCENT), textFormat=text("FFFFFF", bold=True), verticalAlignment="MIDDLE")
    hf = "userEnteredFormat.backgroundColor,userEnteredFormat.textFormat,userEnteredFormat.verticalAlignment"
    bodyf = "userEnteredFormat.textFormat,userEnteredFormat.verticalAlignment"

    # Applications
    f.append(fmt(grid(APPS, 1, ROWS, 0, len(HEADERS)), bodyf, textFormat=text(), verticalAlignment="MIDDLE"))
    f.append(fmt(grid(APPS, 0, 1, 0, len(HEADERS)), hf, **head))
    f.append({"updateDimensionProperties": {"range": {"sheetId": APPS, "dimension": "ROWS", "startIndex": 0, "endIndex": 1},
                                            "properties": {"pixelSize": 30}, "fields": "pixelSize"}})
    for i, (h, width, kind) in enumerate(COLUMNS):
        f.append({"updateDimensionProperties": {"range": {"sheetId": APPS, "dimension": "COLUMNS", "startIndex": i, "endIndex": i + 1},
                                                "properties": {"pixelSize": int(width * 7.2)}, "fields": "pixelSize"}})
        if kind == "date":
            f.append(fmt(grid(APPS, 1, ROWS, i, i + 1), "userEnteredFormat.numberFormat",
                         numberFormat={"type": "DATE", "pattern": "yyyy-mm-dd"}))
        if kind == "int":
            f.append(fmt(grid(APPS, 1, ROWS, i, i + 1), "userEnteredFormat.numberFormat,userEnteredFormat.horizontalAlignment",
                         numberFormat={"type": "NUMBER", "pattern": "0"}, horizontalAlignment="CENTER"))
    f.append(fmt(grid(APPS, 1, ROWS, IDX["Key"], IDX["Key"] + 1), "userEnteredFormat.textFormat",
                 textFormat=text(MUTED, size=9)))
    f.append(fmt(grid(APPS, 1, ROWS, IDX["Notes"], IDX["Notes"] + 1), "userEnteredFormat.wrapStrategy", wrapStrategy="CLIP"))
    f.append({"updateBorders": {"range": grid(APPS, 0, ROWS, 0, len(HEADERS)),
                                "innerHorizontal": {"style": "SOLID", "color": rgb("E3E8EE")},
                                "bottom": {"style": "SOLID", "color": rgb("E3E8EE")}}})
    f.append({"setDataValidation": {"range": grid(APPS, 1, ROWS, IDX["Status"], IDX["Status"] + 1),
                                    "rule": {"condition": {"type": "ONE_OF_RANGE", "values": [{"userEnteredValue": f"=Lists!$A$2:$A${n_st + 1}"}]},
                                             "strict": True, "showCustomUi": True,
                                             "inputMessage": "Pick a status (meanings on the Lists tab)"}}})
    f.append({"setDataValidation": {"range": grid(APPS, 1, ROWS, IDX["Fit"], IDX["Fit"] + 1),
                                    "rule": {"condition": {"type": "NUMBER_BETWEEN", "values": [{"userEnteredValue": "0"}, {"userEnteredValue": "100"}]},
                                             "strict": False, "inputMessage": "Fit score from /rank, 0 to 100"}}})
    for kind in ("Applied on", "Last contact", "Next action date"):
        f.append({"setDataValidation": {"range": grid(APPS, 1, ROWS, IDX[kind], IDX[kind] + 1),
                                        "rule": {"condition": {"type": "DATE_IS_VALID"}, "strict": False}}})

    cf = []
    sc = grid(APPS, 1, ROWS, IDX["Status"], IDX["Status"] + 1)
    for name, bg, fg in STATUSES:
        cf.append({"ranges": [sc], "booleanRule": {"condition": {"type": "TEXT_EQ", "values": [{"userEnteredValue": name}]},
                                                   "format": {"backgroundColor": rgb(bg), "textFormat": {"bold": True, "foregroundColor": rgb(fg)}}}})
    fc = grid(APPS, 1, ROWS, IDX["Fit"], IDX["Fit"] + 1)
    cf.append({"ranges": [fc], "booleanRule": {"condition": {"type": "NUMBER_GREATER_THAN_EQ", "values": [{"userEnteredValue": "75"}]},
                                               "format": {"backgroundColor": rgb("E8F5E9"), "textFormat": {"bold": True, "foregroundColor": rgb("1B5E20")}}}})
    cf.append({"ranges": [fc], "booleanRule": {"condition": {"type": "NUMBER_BETWEEN", "values": [{"userEnteredValue": "60"}, {"userEnteredValue": "74"}]},
                                               "format": {"backgroundColor": rgb("FFF8E1"), "textFormat": {"foregroundColor": rgb("8D6E00")}}}})
    open_ = ",".join(f'${st}2<>"{c}"' for c in closed)
    cf.append({"ranges": [grid(APPS, 1, ROWS, IDX["Next action date"], IDX["Next action date"] + 1)],
               "booleanRule": {"condition": {"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": f'=AND(${nd}2<>"",${nd}2<TODAY(),{open_})'}]},
                               "format": {"backgroundColor": rgb("FDECEA"), "textFormat": {"bold": True, "foregroundColor": rgb("B71C1C")}}}})
    cf.append({"ranges": [grid(APPS, 1, ROWS, 0, len(HEADERS))],
               "booleanRule": {"condition": {"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": '=AND($A2<>"",ISEVEN(ROW()))'}]},
                               "format": {"backgroundColor": rgb("F7F9FB")}}})
    for i, rule in enumerate(cf):
        f.append({"addConditionalFormatRule": {"rule": rule, "index": i}})
    f.append({"setBasicFilter": {"filter": {"range": grid(APPS, 0, ROWS, 0, len(HEADERS))}}})

    # Dashboard
    f.append(fmt(grid(DASH, 0, 40, 0, 8), "userEnteredFormat.textFormat,userEnteredFormat.verticalAlignment",
                 textFormat=text(), verticalAlignment="MIDDLE"))
    for c, px in zip("ABCDEF", (24, 190, 70, 36, 230, 80)):
        i = "ABCDEF".index(c)
        f.append({"updateDimensionProperties": {"range": {"sheetId": DASH, "dimension": "COLUMNS", "startIndex": i, "endIndex": i + 1},
                                                "properties": {"pixelSize": px}, "fields": "pixelSize"}})
    f.append({"updateDimensionProperties": {"range": {"sheetId": DASH, "dimension": "ROWS", "startIndex": 1, "endIndex": 2},
                                            "properties": {"pixelSize": 44}, "fields": "pixelSize"}})
    f.append(fmt(grid(DASH, 1, 2, 1, 2), "userEnteredFormat.textFormat", textFormat=text(ACCENT, bold=True, size=22)))
    f.append(fmt(grid(DASH, 2, 3, 1, 2), "userEnteredFormat.textFormat", textFormat=text(MUTED, size=9, italic=True)))
    for c0, c1 in ((1, 3), (4, 6)):
        f.append(fmt(grid(DASH, 4, 5, c0, c1), "userEnteredFormat.textFormat,userEnteredFormat.borders",
                     textFormat=text(ACCENT, bold=True, size=9),
                     borders={"bottom": {"style": "SOLID_MEDIUM", "color": rgb(ACCENT)}}))
    f.append(fmt(grid(DASH, 4, 5, 2, 3), "userEnteredFormat.horizontalAlignment", horizontalAlignment="CENTER"))
    for i, (name, bg, fg) in enumerate(STATUSES):
        r = 5 + i
        f.append(fmt(grid(DASH, r, r + 1, 1, 2), "userEnteredFormat.backgroundColor,userEnteredFormat.textFormat",
                     backgroundColor=rgb(bg), textFormat=text(fg, bold=True)))
    f.append(fmt(grid(DASH, 5, end + 1, 2, 3), "userEnteredFormat.textFormat,userEnteredFormat.horizontalAlignment,userEnteredFormat.numberFormat",
                 textFormat=text(bold=True), horizontalAlignment="CENTER", numberFormat={"type": "NUMBER", "pattern": "0"}))
    f.append(fmt(grid(DASH, end, end + 1, 1, 3), "userEnteredFormat.textFormat,userEnteredFormat.borders",
                 textFormat=text(bold=True), borders={"top": {"style": "SOLID", "color": rgb(MUTED)}}))
    f.append(fmt(grid(DASH, 5, 5 + len(stats), 5, 6), "userEnteredFormat.textFormat,userEnteredFormat.horizontalAlignment,userEnteredFormat.numberFormat",
                 textFormat=text(bold=True), horizontalAlignment="CENTER", numberFormat={"type": "NUMBER", "pattern": "0"}))
    for r in (10, 12):  # Reply rate, Interview rate (0-based rows of F11, F13)
        f.append(fmt(grid(DASH, r, r + 1, 5, 6), "userEnteredFormat.numberFormat", numberFormat={"type": "PERCENT", "pattern": "0.0%"}))
    f.append({"addConditionalFormatRule": {"index": 0, "rule": {"ranges": [grid(DASH, 13, 14, 4, 6)],
              "booleanRule": {"condition": {"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": "=$F$14>0"}]},
                              "format": {"backgroundColor": rgb("FDECEA"), "textFormat": {"bold": True, "foregroundColor": rgb("B71C1C")}}}}}})
    f.append({"updateBorders": {"range": grid(DASH, 5, 5 + len(stats), 4, 6),
                                "innerHorizontal": {"style": "SOLID", "color": rgb("E3E8EE")},
                                "bottom": {"style": "SOLID", "color": rgb("E3E8EE")}}})
    f.append({"addChart": {"chart": {
        "spec": {"title": "Pipeline", "titleTextFormat": {"fontFamily": FONT, "bold": True, "foregroundColor": rgb(INK)},
                 "fontName": FONT,
                 "basicChart": {"chartType": "BAR", "legendPosition": "NO_LEGEND", "headerCount": 0,
                                "axis": [{"position": "BOTTOM_AXIS", "viewWindowOptions": {"viewWindowMin": 0, "viewWindowMode": "EXPLICIT"}}],
                                "domains": [{"domain": {"sourceRange": {"sources": [grid(DASH, 5, end, 1, 2)]}}}],
                                "series": [{"series": {"sourceRange": {"sources": [grid(DASH, 5, end, 2, 3)]}},
                                            "targetAxis": "BOTTOM_AXIS", "color": rgb(ACCENT),
                                            "dataLabel": {"type": "DATA"}}]}},
        "position": {"overlayPosition": {"anchorCell": {"sheetId": DASH, "rowIndex": end + 2, "columnIndex": 1},
                                         "widthPixels": 600, "heightPixels": 300}}}}})

    # Follow-ups
    f.append(fmt(grid(FOLLOW, 1, 300, 0, 7), bodyf, textFormat=text(), verticalAlignment="MIDDLE"))
    f.append(fmt(grid(FOLLOW, 0, 1, 0, 7), hf, **head))
    f.append(fmt(grid(FOLLOW, 1, 300, 0, 1), "userEnteredFormat.numberFormat", numberFormat={"type": "DATE", "pattern": "yyyy-mm-dd"}))
    for i, px in enumerate((120, 160, 240, 130, 260, 180, 280)):
        f.append({"updateDimensionProperties": {"range": {"sheetId": FOLLOW, "dimension": "COLUMNS", "startIndex": i, "endIndex": i + 1},
                                                "properties": {"pixelSize": px}, "fields": "pixelSize"}})
    f.append({"addConditionalFormatRule": {"index": 0, "rule": {"ranges": [grid(FOLLOW, 1, 300, 0, 1)],
              "booleanRule": {"condition": {"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": "=AND(ISNUMBER($A2),$A2<TODAY())"}]},
                              "format": {"textFormat": {"bold": True, "foregroundColor": rgb("B71C1C")}}}}}})

    # Lists
    f.append(fmt(grid(LISTS, 1, 30, 0, 2), bodyf, textFormat=text(), verticalAlignment="MIDDLE"))
    f.append(fmt(grid(LISTS, 0, 1, 0, 2), hf, **head))
    for i, (name, bg, fg) in enumerate(STATUSES):
        f.append(fmt(grid(LISTS, 1 + i, 2 + i, 0, 1), "userEnteredFormat.backgroundColor,userEnteredFormat.textFormat",
                     backgroundColor=rgb(bg), textFormat=text(fg, bold=True)))
    for i, px in enumerate((150, 260)):
        f.append({"updateDimensionProperties": {"range": {"sheetId": LISTS, "dimension": "COLUMNS", "startIndex": i, "endIndex": i + 1},
                                                "properties": {"pixelSize": px}, "fields": "pixelSize"}})
    f.append({"addProtectedRange": {"protectedRange": {"range": grid(LISTS, 0, 30, 0, 2), "warningOnly": True,
                                                       "description": "The status list drives the dropdowns and the dashboard"}}})

    return {"structure": structure, "values": values, "format": f}


if __name__ == "__main__":
    json.dump(build(), sys.stdout, indent=1)
