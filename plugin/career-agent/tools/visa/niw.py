#!/usr/bin/env python3
"""NIW (EB-2 National Interest Waiver) evidence builder: what you have for each prong, what's missing, and
which job-search work (proof project, posts, talks) also counts as evidence.

    python tools/visa/niw.py status [--json]
    python tools/visa/niw.py add --title "…" --prong 2 --kind letter|publication|citation|adoption|media|judging|award|employer-doc|other [--status idea|requested|in-hand|final] [--url …]
    python tools/visa/niw.py set <id> --status in-hand
    python tools/visa/niw.py citations [--fetch]     citation counts per DOI (OpenAlex), kept with history

me/niw.yaml holds the endeavor, exhibits and letters (template: me.example/niw.yaml). Planning help, not
legal advice: an immigration attorney should review the petition.

The three prongs (Matter of Dhanasar): 1) the proposed endeavor has substantial merit and national
importance; 2) you're well positioned to advance it; 3) on balance, waiving the job offer and labor
certification benefits the US.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.request
from datetime import date
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common.paths import me_dir  # noqa: E402

KINDS = ["publication", "citation", "letter", "adoption", "media", "judging", "award", "employer-doc", "plan", "other"]
STATUSES = ["idea", "requested", "in-hand", "final"]
# What a reasonable petition usually carries; a planning checklist, not a legal standard.
CHECKLIST = {
    1: [("plan", 1, "a written proposed endeavor and plan (specific, beyond one employer)"),
        ("other", 2, "evidence the endeavor matters nationally (government priorities, industry reports, adoption beyond one company)")],
    2: [("letter", 3, "recommendation letters (at least 2 from people who don't work with you)"),
        ("publication", 1, "publications or public technical work tied to the endeavor"),
        ("adoption", 1, "evidence others use your work (stars, forks, downloads, citations, customers)"),
        ("employer-doc", 1, "documented impact at work (letters, internal metrics you may disclose)")],
    3: [("other", 1, "why labor certification is impractical for this endeavor, and why it's urgent")],
}


def load(me: Path) -> dict:
    p = me / "niw.yaml"
    return (yaml.safe_load(p.read_text()) or {}) if p.exists() else {"endeavor": "", "exhibits": [], "letters": [], "publications": []}


def save(me: Path, d: dict) -> None:
    (me / "niw.yaml").write_text(yaml.safe_dump(d, sort_keys=False, allow_unicode=True, width=110))


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:48]


def citations_state(me: Path) -> dict:
    p = me / "state" / "citations.json"
    return json.loads(p.read_text()) if p.exists() else {"history": []}


def fetch_citations(dois: list[str], fetcher=None) -> dict[str, int | None]:
    """cited_by_count per DOI from OpenAlex (polite: one request each, a contact UA)."""
    out: dict[str, int | None] = {}
    for doi in dois:
        url = f"https://api.openalex.org/works/doi:{doi}"
        try:
            if fetcher:
                body = fetcher(url)
            else:
                req = urllib.request.Request(url, headers={"User-Agent": "my-career-agent (https://github.com/ayushjainid/mycareeragent)"})
                with urllib.request.urlopen(req, timeout=20) as r:
                    body = r.read().decode()
            out[doi] = int(json.loads(body).get("cited_by_count"))
        except Exception:  # noqa: BLE001
            out[doi] = None
    return out


def footprint_items(me: Path) -> list[dict]:
    """Published posts and proof projects that can double as adoption/public-work evidence."""
    items = []
    fp = me / "footprint.yaml"
    if fp.exists():
        for p in (yaml.safe_load(fp.read_text()) or {}).get("posts") or []:
            if p.get("status") == "published":
                items.append({"title": p["title"], "kind": "media" if p.get("kind") in ("talk", "article", "post") else "adoption", "url": p.get("url", ""), "from": "footprint"})
    pf = me / "portfolio.yaml"
    if pf.exists():
        for c in (yaml.safe_load(pf.read_text()) or {}).get("projects") or (yaml.safe_load(pf.read_text()) or {}).get("case_studies") or []:
            if isinstance(c, dict) and c.get("public") and c.get("url"):
                items.append({"title": c.get("title") or c.get("name"), "kind": "adoption", "url": c["url"], "from": "portfolio"})
    return items


def status(d: dict, me: Path) -> dict:
    ex = list(d.get("exhibits") or [])
    known = {e.get("url") for e in ex if e.get("url")}
    suggested = [i for i in footprint_items(me) if i["url"] not in known]
    letters = d.get("letters") or []
    out = {"endeavor": bool((d.get("endeavor") or "").strip()), "prongs": {}, "letters": {}, "suggested_from_job_search": suggested, "next": []}
    for prong, needs in CHECKLIST.items():
        items = [e for e in ex if prong in (e.get("prong") if isinstance(e.get("prong"), list) else [e.get("prong")])]
        rows = []
        for kind, n, what in needs:
            have = [e for e in items if e.get("kind") == kind and e.get("status") in ("in-hand", "final")]
            if kind == "letter":
                have = [x for x in letters if x.get("status") in ("in-hand", "final")]
            rows.append({"need": what, "want": n, "have": len(have), "ok": len(have) >= n})
        out["prongs"][prong] = {"items": len(items), "checks": rows}
    indep = [x for x in letters if x.get("relation") == "independent"]
    out["letters"] = {"total": len(letters), "independent": len(indep), "in_hand": sum(1 for x in letters if x.get("status") in ("in-hand", "final"))}
    if not out["endeavor"]:
        out["next"].append("Write the proposed endeavor: what you'll do, for whom beyond one employer, and how its benefit is national.")
    if len(indep) < 2:
        out["next"].append(f"Find {2 - len(indep)} more independent recommenders (people who know your work but haven't worked with you).")
    for prong, v in out["prongs"].items():
        for r in v["checks"]:
            if not r["ok"]:
                out["next"].append(f"Prong {prong}: {r['need']} ({r['have']}/{r['want']})")
    if suggested:
        out["next"].append(f"{len(suggested)} published job-search item(s) could be exhibits: add them with `niw.py add`.")
    cs = citations_state(me)
    if cs.get("history"):
        last = cs["history"][-1]
        out["citations"] = {"date": last["date"], "total": sum(v for v in last["counts"].values() if v)}
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    st = sub.add_parser("status"); st.add_argument("--json", action="store_true")
    ad = sub.add_parser("add"); ad.add_argument("--title", required=True); ad.add_argument("--prong", type=int, action="append", required=True)
    ad.add_argument("--kind", choices=KINDS, required=True); ad.add_argument("--status", choices=STATUSES, default="idea"); ad.add_argument("--url", default=""); ad.add_argument("--notes", default="")
    se = sub.add_parser("set"); se.add_argument("id"); se.add_argument("--status", choices=STATUSES, required=True)
    ci = sub.add_parser("citations"); ci.add_argument("--fetch", action="store_true")
    a = ap.parse_args(argv)
    d = load(a.me)
    if a.cmd == "add":
        e = {"id": slug(a.title), "title": a.title, "prong": a.prong, "kind": a.kind, "status": a.status, "url": a.url, "notes": a.notes, "added": date.today().isoformat()}
        d.setdefault("exhibits", []).append(e)
        save(a.me, d)
        print(e["id"])
    elif a.cmd == "set":
        e = next((x for x in d.get("exhibits") or [] if x.get("id") == a.id), None) or next((x for x in d.get("letters") or [] if x.get("id") == a.id), None)
        if not e:
            sys.exit(f"no exhibit or letter {a.id}")
        e["status"] = a.status
        save(a.me, d)
        print(f"{a.id}: {a.status}")
    elif a.cmd == "citations":
        dois = [p["doi"] for p in d.get("publications") or [] if p.get("doi")]
        cs = citations_state(a.me)
        if a.fetch and dois:
            counts = fetch_citations(dois)
            cs.setdefault("history", []).append({"date": date.today().isoformat(), "source": "OpenAlex", "counts": counts})
            (a.me / "state").mkdir(parents=True, exist_ok=True)
            (a.me / "state" / "citations.json").write_text(json.dumps(cs, indent=1))
        last = (cs.get("history") or [{}])[-1]
        print(json.dumps({"publications": len(dois), "latest": last}, indent=1))
    else:
        r = status(d, a.me)
        if a.json:
            print(json.dumps(r, indent=1))
            return 0
        print("Planning help, not legal advice.")
        print(f"Endeavor written: {'yes' if r['endeavor'] else 'no'} · letters {r['letters']['in_hand']}/{r['letters']['total']} in hand, {r['letters']['independent']} independent"
              + (f" · citations {r['citations']['total']} ({r['citations']['date']})" if r.get("citations") else ""))
        for prong, v in r["prongs"].items():
            print(f"Prong {prong}: " + "; ".join(f"{c['need'].split(' (')[0]} {c['have']}/{c['want']}" for c in v["checks"]))
        for n in r["next"]:
            print(f"- {n}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
