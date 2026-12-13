#!/usr/bin/env python3
"""Recruiter-search keywords: the skills and titles that recur in the postings you target, and how much
of that your LinkedIn or GitHub profile text already covers.

    python tools/insights/keywords.py top [--days 30] [--n 25]
    python tools/insights/keywords.py check profile.txt [--days 30]     coverage of a draft headline/About text

Uses the job finder's skill list on recent candidate files. Only suggests keywords you can back up:
`check` marks the ones that also appear in me/cv.yaml or me/profile.md, and lists the rest as
"in demand, not on your CV" (don't add those to a profile unless they're true).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from common.paths import me_dir  # noqa: E402

# A compact skill vocabulary for AI / FDE / solutions / backend roles (lowercase; regex-safe words).
SKILLS = ["python", "typescript", "javascript", "java", "go", "c++", "sql", "spark", "airflow", "kafka", "dbt", "snowflake", "databricks", "bigquery",
          "aws", "gcp", "azure", "kubernetes", "docker", "terraform", "react", "node", "fastapi", "rest", "graphql", "grpc",
          "llm", "llms", "rag", "agents", "agentic", "evals", "prompt engineering", "fine-tuning", "embeddings", "vector database", "langchain", "mcp",
          "openai", "anthropic", "pytorch", "machine learning", "nlp", "genai", "generative ai", "customer-facing", "stakeholders", "solution design",
          "prototyping", "system design", "distributed systems", "data pipelines", "etl", "retail media", "adtech", "advertising", "e-commerce"]
TITLES = ["forward deployed engineer", "applied ai engineer", "ai engineer", "solutions architect", "solutions engineer", "customer engineer",
          "software engineer", "machine learning engineer", "deployment strategist", "member of technical staff"]


def corpus(me: Path, days: int) -> list[str]:
    texts = []
    cutoff = date.today() - timedelta(days=days)
    for f in sorted((me / "state").glob("candidates-*.json")):
        try:
            if date.fromisoformat(f.stem.rsplit("candidates-", 1)[-1]) < cutoff:
                continue
        except ValueError:
            continue
        for c in json.loads(f.read_text()).get("candidates") or []:
            texts.append(f"{c.get('title', '')}\n{c.get('description', '')}".lower())
    return texts


def has(text: str, term: str) -> bool:
    return re.search(rf"(?<![a-z0-9]){re.escape(term)}(?![a-z0-9])", text) is not None


def top(texts: list[str], n: int = 25) -> dict:
    sk = Counter(t for t in SKILLS for x in texts if has(x, t))
    ti = Counter(t for t in TITLES for x in texts if has(x.split("\n", 1)[0], t))
    return {"postings": len(texts), "skills": sk.most_common(n), "titles": ti.most_common(8)}


def check(profile_text: str, me: Path, t: dict) -> dict:
    prof = profile_text.lower()
    facts = "".join(p.read_text() for p in (me / "cv.yaml", me / "profile.md") if p.exists()).lower()
    covered, add_true, not_on_cv = [], [], []
    for term, n in t["skills"]:
        if has(prof, term):
            covered.append(term)
        elif has(facts, term):
            add_true.append((term, n))
        else:
            not_on_cv.append((term, n))
    return {"covered": covered, "add (on your CV, missing from the profile)": add_true[:12], "in demand, not on your CV (only add if true)": not_on_cv[:10],
            "coverage": round(len(covered) / max(1, len(covered) + len(add_true)), 2)}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    tp = sub.add_parser("top"); tp.add_argument("--days", type=int, default=30); tp.add_argument("--n", type=int, default=25)
    ck = sub.add_parser("check"); ck.add_argument("profile", type=Path); ck.add_argument("--days", type=int, default=30)
    a = ap.parse_args(argv)
    t = top(corpus(a.me, a.days), getattr(a, "n", 25))
    if a.cmd == "top":
        print(json.dumps(t, indent=1))
    else:
        print(json.dumps(check(a.profile.read_text(), a.me, t), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
