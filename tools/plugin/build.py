#!/usr/bin/env python3
"""Build the Claude Code plugin (plugin/career-agent/) from this repo.

    python tools/plugin/build.py            # (re)generate plugin/career-agent/
    python tools/plugin/build.py --check    # CI: fail if the committed plugin is out of date

The repo is the template install (clone it, run Claude in it). The plugin is the same framework for
people who'd rather install it into any folder:

    /plugin marketplace add ayushjainid/mycareeragent
    /plugin install career-agent@mycareeragent

What the build does:
- copies commands, the reviewer agent, the skill references, tools (the bundled scout, not its source),
  data, me.example and the docs;
- rewrites framework paths in the Markdown (`tools/…`, `data/…`, `.claude/skills/career-agent/…`,
  `me.example/…`) to ${CLAUDE_PLUGIN_ROOT}/…, which Claude Code substitutes when it loads them;
- turns CLAUDE.md (which plugins don't load) into the plugin skill's SKILL.md, so the rules travel;
- leaves `me/` relative: the user's data lives in their own folder, never inside the plugin.
"""
from __future__ import annotations

import argparse
import filecmp
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "plugin" / "career-agent"
VAR = "${CLAUDE_PLUGIN_ROOT}"

COPY_TREES = ["data", "me.example", "tools/common", "tools/cv", "tools/tracker", "tools/sponsors", "tools/visa", "tools/comp",
              "tools/insights", "tools/portfolio", "tools/practice", "tools/registry"]
COPY_FILES = ["tools/scout/dist/scout.mjs", "requirements.txt", "LICENSE", "THIRD_PARTY_NOTICES.md"]
IGNORE = shutil.ignore_patterns("__pycache__", "*.pyc", ".pytest_cache", "node_modules")

# A framework path at the start of a token (after space, backtick, quote, bracket or line start).
PATH_RE = re.compile(r"(?<![\w/.${}-])(\.claude/skills/career-agent/|\.claude/agents/|tools/|data/|me\.example/|requirements\.txt\b)")


def rewrite(md: str) -> str:
    def sub(m: re.Match) -> str:
        p = m.group(1)
        if p == ".claude/skills/career-agent/":
            return f"{VAR}/skills/career-agent/"
        if p == ".claude/agents/":
            return f"{VAR}/agents/"
        return f"{VAR}/{p}"
    return PATH_RE.sub(sub, md)


def skill_md(claude_md: str, index_md: str) -> str:
    """CLAUDE.md's rules + the reference index, as the plugin's always-relevant skill."""
    body = claude_md.split("\n", 1)[1] if claude_md.startswith("# ") else claude_md
    index = index_md.split("---", 2)[2] if index_md.startswith("---") else index_md
    front = ("---\nname: career-agent\ndescription: Job-search agent rules and references. Use for any job-search task: finding and "
             "ranking roles, tailoring CVs and cover letters, filling application forms, the tracker, interviews, visas and offers. "
             "Read before running any /career-agent command.\n---\n\n")
    note = ("> Installed as a plugin: the framework lives at `${CLAUDE_PLUGIN_ROOT}`; the user's data lives in `me/` in the "
            "folder Claude is running in (created by `/setup`).\n\n")
    return front + "# Career Agent\n\n" + note + rewrite(body).strip() + "\n\n" + rewrite(index).strip() + "\n"


def build(dest: Path) -> None:
    if dest.exists():
        shutil.rmtree(dest)
    (dest / ".claude-plugin").mkdir(parents=True)
    version = (ROOT / "VERSION").read_text().strip()
    manifest = {
        "name": "career-agent",
        "displayName": "My Career Agent",
        "version": version,
        "description": "A job-search agent: finds and ranks roles, tailors CVs (Word, PDF, LaTeX) and cover letters, fills forms "
                       "for you to submit, keeps a Google Sheets tracker, reads replies in Gmail, and preps interviews, visas and offers.",
        "author": {"name": "My Career Agent contributors", "url": "https://github.com/ayushjainid/mycareeragent"},
        "homepage": "https://github.com/ayushjainid/mycareeragent",
        "repository": "https://github.com/ayushjainid/mycareeragent",
        "license": "MIT",
        "keywords": ["jobs", "job-search", "resume", "cv", "career", "interview", "h1b"],
    }
    (dest / ".claude-plugin" / "plugin.json").write_text(json.dumps(manifest, indent=2) + "\n")

    (dest / "commands").mkdir()
    for p in sorted((ROOT / ".claude" / "commands").glob("*.md")):
        (dest / "commands" / p.name).write_text(rewrite(p.read_text()))
    (dest / "agents").mkdir()
    for p in sorted((ROOT / ".claude" / "agents").glob("*.md")):
        (dest / "agents" / p.name).write_text(rewrite(p.read_text()))
    sk = dest / "skills" / "career-agent"
    sk.mkdir(parents=True)
    for p in sorted((ROOT / ".claude" / "skills" / "career-agent").glob("*.md")):
        if p.name != "SKILL.md":
            (sk / p.name).write_text(rewrite(p.read_text()))
    (sk / "SKILL.md").write_text(skill_md((ROOT / "CLAUDE.md").read_text(), (ROOT / ".claude" / "skills" / "career-agent" / "SKILL.md").read_text()))

    for t in COPY_TREES:
        shutil.copytree(ROOT / t, dest / t, ignore=IGNORE)
    for f in COPY_FILES:
        (dest / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / f, dest / f)
    (dest / "README.md").write_text(
        "# My Career Agent (Claude Code plugin)\n\n"
        "Generated from the repo by `tools/plugin/build.py`; edit the repo, not this folder.\n\n"
        "```\n/plugin marketplace add ayushjainid/mycareeragent\n/plugin install career-agent@mycareeragent\n```\n\n"
        "Then, in the folder where you want your job-search data to live, run `/career-agent:setup`. Needs Node 20+ and "
        "Python 3.10+ (`pip install -r ${CLAUDE_PLUGIN_ROOT}/requirements.txt`, which `/setup` does for you).\n"
        "See https://github.com/ayushjainid/mycareeragent for the full guide.\n")


def same(a: Path, b: Path) -> list[str]:
    diffs: list[str] = []
    cmp = filecmp.dircmp(a, b, ignore=["__pycache__"])
    diffs += [f"only in built: {x}" for x in cmp.left_only] + [f"only in committed: {x}" for x in cmp.right_only]
    diffs += [f"differs: {x}" for x in cmp.diff_files]
    for sub in cmp.common_dirs:
        diffs += [f"{sub}/{d}" for d in same(a / sub, b / sub)]
    return diffs


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.check:
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp) / "career-agent"
            build(t)
            d = same(t, OUT) if OUT.exists() else ["plugin/career-agent/ is missing"]
            for x in d[:30]:
                print(x)
            if d:
                print("plugin is out of date: run python tools/plugin/build.py and commit plugin/")
                return 1
            print("plugin up to date")
            return 0
    build(OUT)
    n = sum(1 for _ in OUT.rglob("*") if _.is_file())
    print(f"built {OUT.relative_to(ROOT)} ({n} files)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
