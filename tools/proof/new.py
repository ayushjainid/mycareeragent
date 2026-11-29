#!/usr/bin/env python3
"""Scaffold a proof-of-skill project you can publish: an AI analytics copilot with tools, MCP and evals.

    python tools/proof/new.py retail-media-copilot --out ~/code/retail-media-copilot \
        --title "Retail media copilot" --one-liner "Ask your ad data questions in plain English." [--domain retail_media]

Creates a standalone repo folder (git init it yourself) with synthetic data, read-only SQL tools, an MCP
server, a Claude tool-use agent and a 30-question eval set. It runs offline end to end except the agent,
which needs your own API key. /proof walks you through building, measuring and writing it up.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
TEMPLATES = {"analytics_copilot": HERE / "templates" / "analytics_copilot"}
DOMAINS = {"retail_media": {"domain": "retail-media advertising", "template": "analytics_copilot",
                            "problem": "Retail media analysts answer the same campaign questions by hand: which campaigns are wasting spend, which retailer performs best, why ROAS moved."}}


def scaffold(name: str, out: Path, title: str, one_liner: str, domain: str = "retail_media") -> Path:
    if out.exists() and any(out.iterdir()):
        sys.exit(f"{out} exists and isn't empty")
    d = DOMAINS[domain]
    src = TEMPLATES[d["template"]]
    shutil.copytree(src, out, ignore=shutil.ignore_patterns("__pycache__", "*.db", "answers.jsonl", "report.md", "*.tmpl"), dirs_exist_ok=True)
    n = len(yaml.safe_load((src / "evals" / "questions.yaml").read_text())["questions"])
    (out / "README.md").write_text((src / "README.md.tmpl").read_text().format(title=title, one_liner=one_liner, problem=d["problem"], domain=d["domain"], n_questions=n))
    (out / "requirements.txt").write_text("pyyaml>=6\n# optional: the MCP server and the Claude agent\nmcp>=1.0\nanthropic>=0.40\n")
    (out / ".gitignore").write_text("data/*.db\nevals/answers.jsonl\n__pycache__/\n.env\n")
    lic = (HERE.parents[1] / "LICENSE").read_text().replace("The career-agent contributors", "<your name>").replace("The My Career Agent contributors", "<your name>")
    (out / "LICENSE").write_text(lic)
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("name")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--title", required=True)
    ap.add_argument("--one-liner", required=True)
    ap.add_argument("--domain", default="retail_media", choices=sorted(DOMAINS))
    ap.add_argument("--check", action="store_true", help="generate data and run the eval self-check after scaffolding")
    a = ap.parse_args(argv)
    out = scaffold(a.name, a.out.expanduser(), a.title, a.one_liner, a.domain)
    print(f"created {out}")
    if a.check:
        subprocess.run([sys.executable, str(out / "data" / "generate.py")], check=True)
        return subprocess.run([sys.executable, str(out / "evals" / "run.py"), "--self-check"]).returncode
    return 0


if __name__ == "__main__":
    sys.exit(main())
