#!/usr/bin/env python3
"""Practice kit for 4-level, 90-minute coding assessments (the CodeSignal "industry coding" format).

    python tools/practice/practice.py list
    python tools/practice/practice.py new in_memory_db            # workspace in me/practice/<date>-in_memory_db/
    python tools/practice/practice.py test me/practice/2026-12-01-in_memory_db --level 2
    python tools/practice/practice.py done me/practice/2026-12-01-in_memory_db --minutes 85 [--notes "..."]
    python tools/practice/practice.py verify                       # CI: every problem's tests pass on its reference

Each problem's README describes the levels; tests for level N run levels 1..N. `done` records the
time and the highest level passed in me/interviews/practice.csv, which /mock and /report read.
For real assessments the agent helps you prepare and debrief; it never works on a live test.
"""
from __future__ import annotations

import argparse
import csv
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from common.paths import me_dir  # noqa: E402
PROBLEMS = Path(__file__).resolve().parent / "problems"
STARTER = '''"""{title}: see README.md. Implement the class below; run the tests level by level."""


class {cls}:
    pass
'''
CLASSES = {"in_memory_db": "InMemoryDB", "bank_system": "Bank", "rate_limiter": "RateLimiter", "llm_tool_loop": "Agent", "log_ingest": "Ingest"}
CONFTEST = '''import pytest


def pytest_configure(config):
    for i in range(1, 5):
        config.addinivalue_line("markers", f"level{i}: level {i} tests")
'''


def run_tests(workspace: Path, level: int) -> tuple[int, str]:
    marks = " or ".join(f"level{i}" for i in range(1, level + 1))
    p = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "-m", marks, str(workspace / "tests")],
                       cwd=workspace, capture_output=True, text=True, env={"PYTHONPATH": str(workspace), "PATH": "/usr/bin:/bin"})
    return p.returncode, p.stdout + p.stderr


def highest_level(workspace: Path) -> int:
    best = 0
    for lvl in range(1, 5):
        if run_tests(workspace, lvl)[0] == 0:
            best = lvl
        else:
            break
    return best


def new(name: str, me: Path) -> Path:
    src = PROBLEMS / name
    if not src.exists():
        sys.exit(f"no problem {name!r}; try: {', '.join(sorted(CLASSES))}")
    ws = me / "practice" / f"{date.today().isoformat()}-{name}"
    if ws.exists():
        sys.exit(f"{ws} exists already")
    ws.mkdir(parents=True)
    shutil.copy(src / "README.md", ws / "README.md")
    shutil.copytree(src / "tests", ws / "tests")
    (ws / "tests" / "conftest.py").write_text(CONFTEST)
    (ws / "solution.py").write_text(STARTER.format(title=name.replace("_", " ").title(), cls=CLASSES[name]))
    return ws


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    n = sub.add_parser("new"); n.add_argument("problem")
    t = sub.add_parser("test"); t.add_argument("workspace", type=Path); t.add_argument("--level", type=int, default=1)
    d = sub.add_parser("done"); d.add_argument("workspace", type=Path); d.add_argument("--minutes", type=int, required=True); d.add_argument("--notes", default="")
    sub.add_parser("verify")
    a = ap.parse_args(argv)

    if a.cmd == "list":
        for p in sorted(PROBLEMS.iterdir()):
            if p.is_dir():
                print(f"{p.name:<16} {(p / 'README.md').read_text().splitlines()[0].lstrip('# ')}")
    elif a.cmd == "new":
        ws = new(a.problem, a.me)
        print(f"{ws}\nRead README.md, set a 90-minute timer, edit solution.py, then: practice.py test {ws} --level 1")
    elif a.cmd == "test":
        code, outp = run_tests(a.workspace, a.level)
        print(outp.strip().splitlines()[-1] if outp.strip() else outp)
        if code:
            print(outp)
        return code
    elif a.cmd == "done":
        lvl = highest_level(a.workspace)
        log = a.me / "interviews" / "practice.csv"
        log.parent.mkdir(parents=True, exist_ok=True)
        new_file = not log.exists()
        with log.open("a", newline="") as f:
            w = csv.writer(f)
            if new_file:
                w.writerow(["date", "problem", "level_passed", "minutes", "notes"])
            w.writerow([date.today().isoformat(), a.workspace.name.split("-", 3)[-1], lvl, a.minutes, a.notes])
        print(f"level {lvl}/4 in {a.minutes} min, logged to {log}")
    elif a.cmd == "verify":
        bad = 0
        for p in sorted(PROBLEMS.iterdir()):
            if not p.is_dir():
                continue
            tmp = Path(subprocess.run(["mktemp", "-d"], capture_output=True, text=True).stdout.strip())
            shutil.copytree(p / "tests", tmp / "tests")
            (tmp / "tests" / "conftest.py").write_text(CONFTEST)
            shutil.copy(p / "_reference" / "solution.py", tmp / "solution.py")
            code, outp = run_tests(tmp, 4)
            print(f"{p.name}: {'ok' if code == 0 else 'FAIL'}  {outp.strip().splitlines()[-1] if outp.strip() else ''}")
            bad += code != 0
            starter = tmp / "starter"
            starter.mkdir()
            shutil.copytree(p / "tests", starter / "tests")
            (starter / "tests" / "conftest.py").write_text(CONFTEST)
            (starter / "solution.py").write_text(STARTER.format(title=p.name, cls=CLASSES[p.name]))
            if run_tests(starter, 1)[0] == 0:
                print(f"{p.name}: level-1 tests pass on the empty starter (tests too weak)")
                bad += 1
        return 1 if bad else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
