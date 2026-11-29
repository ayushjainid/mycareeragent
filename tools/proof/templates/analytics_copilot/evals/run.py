#!/usr/bin/env python3
"""Grade the copilot's answers against gold SQL run on the current database.

    python evals/run.py evals/answers.jsonl          answers: one {"id": "q01", "answer": "1234"} per line
    python evals/run.py --self-check                 grade the gold SQL against itself (must be 100%)

Numbers match within the question's decimals (or 1%); text matches case-insensitively.
Writes evals/report.md with the score and every miss.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "copilot"))
import tools  # noqa: E402


def gold(q: dict, db: Path) -> object:
    r = tools.run_sql(q["sql"], db)
    return r["rows"][0][0] if r["rows"] else None


def parse_number(s) -> float | None:
    m = re.search(r"-?\d[\d,]*\.?\d*", str(s))
    return float(m.group(0).replace(",", "")) if m else None


def correct(q: dict, expected, answer) -> bool:
    if expected is None:
        return answer in (None, "", "none", "null")
    if q["kind"] == "number":
        got = parse_number(answer)
        if got is None:
            return False
        exp = float(expected)
        tol = max(0.5 * 10 ** -q.get("decimals", 2), abs(exp) * 0.01)
        return abs(got - exp) <= tol
    return str(answer).strip().strip(".").lower() == str(expected).strip().lower()


def grade(answers: dict[str, str], db: Path) -> dict:
    qs = yaml.safe_load((HERE / "questions.yaml").read_text())["questions"]
    results = []
    for q in qs:
        exp = gold(q, db)
        ans = answers.get(q["id"])
        results.append({"id": q["id"], "question": q["question"], "expected": exp, "answer": ans, "ok": ans is not None and correct(q, exp, ans)})
    n = sum(r["ok"] for r in results)
    return {"score": n, "total": len(qs), "accuracy": round(n / len(qs), 3), "results": results}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("answers", nargs="?", type=Path)
    ap.add_argument("--self-check", action="store_true")
    ap.add_argument("--db", type=Path, default=tools.DB)
    a = ap.parse_args()
    if a.self_check:
        qs = yaml.safe_load((HERE / "questions.yaml").read_text())["questions"]
        answers = {q["id"]: str(gold(q, a.db)) for q in qs}
    elif a.answers:
        answers = {d["id"]: d.get("answer") for d in (json.loads(l) for l in a.answers.read_text().splitlines() if l.strip())}
    else:
        ap.error("give an answers file or --self-check")
    r = grade(answers, a.db)
    misses = [x for x in r["results"] if not x["ok"]]
    report = [f"# Eval: {r['score']}/{r['total']} ({r['accuracy'] * 100:.1f}%)", ""]
    if misses:
        report += ["| id | question | expected | answer |", "|---|---|---|---|"]
        report += [f"| {m['id']} | {m['question']} | {m['expected']} | {m['answer']} |" for m in misses]
    (HERE / "report.md").write_text("\n".join(report) + "\n")
    print(report[0])
    for m in misses:
        print(f"  {m['id']}: expected {m['expected']!r}, got {m['answer']!r}")
    return 0 if not misses or not a.self_check else 1


if __name__ == "__main__":
    sys.exit(main())
