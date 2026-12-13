#!/usr/bin/env python3
"""Practice kit for 4-level, 90-minute coding assessments (the CodeSignal "industry coding" format).

    python tools/practice/practice.py list
    python tools/practice/practice.py new in_memory_db            # workspace in me/practice/<date>-in_memory_db/
    python tools/practice/practice.py test me/practice/2026-12-01-in_memory_db --level 2   passing unlocks the next level
    python tools/practice/practice.py status me/practice/2026-12-01-in_memory_db           time left, levels reached and when
    python tools/practice/practice.py done me/practice/2026-12-01-in_memory_db [--minutes 85] [--notes "..."]
    python tools/practice/practice.py verify                       # CI: every problem's tests pass on its reference

Like the real format, you see one level at a time: the workspace README starts with level 1, and passing
`test --level N` adds level N+1. The 90-minute clock starts at `new`; `status` shows time left and the
minute each level was reached. Tests for level N run levels 1..N. `done` records the time and the highest
level passed in me/interviews/practice.csv, which /mock and /report read.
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


import json as _json
import re as _re
from datetime import datetime as _dt


def split_levels(readme: str) -> tuple[str, list[str]]:
    """The README's intro and its '## Level N' sections."""
    parts = _re.split(r"(?m)^(?=## Level \d)", readme)
    return parts[0], parts[1:]


def session(ws: Path) -> dict:
    p = ws / ".session.json"
    return _json.loads(p.read_text()) if p.exists() else {}


def save_session(ws: Path, s: dict) -> None:
    (ws / ".session.json").write_text(_json.dumps(s, indent=1))


def unlock(ws: Path, level: int) -> bool:
    """Show level `level` in the workspace README (once). Returns True if it was newly shown."""
    s = session(ws)
    if not s or level <= s.get("unlocked", 1) or level > 4:
        return False
    _, levels = split_levels((PROBLEMS / s["problem"] / "README.md").read_text())
    if level - 1 < len(levels):
        with (ws / "README.md").open("a") as f:
            f.write("\n" + levels[level - 1])
    s["unlocked"] = level
    save_session(ws, s)
    return True


def new(name: str, me: Path) -> Path:
    src = PROBLEMS / name
    if not src.exists():
        sys.exit(f"no problem {name!r}; try: {', '.join(sorted(CLASSES))}")
    ws = me / "practice" / f"{date.today().isoformat()}-{name}"
    if ws.exists():
        sys.exit(f"{ws} exists already")
    ws.mkdir(parents=True)
    intro, levels = split_levels((src / "README.md").read_text())
    (ws / "README.md").write_text(intro + (levels[0] if levels else ""))
    save_session(ws, {"problem": name, "started": _dt.now().isoformat(timespec="seconds"), "minutes": 90, "unlocked": 1, "reached": {}})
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
    st = sub.add_parser("status"); st.add_argument("workspace", type=Path)
    d = sub.add_parser("done"); d.add_argument("workspace", type=Path); d.add_argument("--minutes", type=int); d.add_argument("--notes", default="")
    sub.add_parser("verify")
    a = ap.parse_args(argv)

    if a.cmd == "list":
        for p in sorted(PROBLEMS.iterdir()):
            if p.is_dir():
                print(f"{p.name:<16} {(p / 'README.md').read_text().splitlines()[0].lstrip('# ')}")
    elif a.cmd == "new":
        ws = new(a.problem, a.me)
        print(f"{ws}\nThe 90-minute clock has started. Read README.md (level 1 only), edit solution.py, then: practice.py test {ws} --level 1")
    elif a.cmd == "test":
        s = session(a.workspace)
        if s and a.level > s.get("unlocked", 1):
            print(f"Level {a.level} isn't unlocked yet: pass level {s.get('unlocked', 1)} first.")
            return 2
        code, outp = run_tests(a.workspace, a.level)
        print(outp.strip().splitlines()[-1] if outp.strip() else outp)
        if code:
            print(outp)
        elif s:
            mins = round((_dt.now() - _dt.fromisoformat(s["started"])).total_seconds() / 60)
            s = session(a.workspace)
            s.setdefault("reached", {}).setdefault(str(a.level), mins)
            save_session(a.workspace, s)
            if unlock(a.workspace, a.level + 1):
                print(f"Level {a.level} passed at {mins} min. Level {a.level + 1} is now in README.md.")
            elif a.level >= 4:
                print(f"All four levels passed at {mins} min.")
        return code
    elif a.cmd == "status":
        s = session(a.workspace)
        if not s:
            print("No session clock for this workspace (made before timers existed).")
            return 0
        mins = round((_dt.now() - _dt.fromisoformat(s["started"])).total_seconds() / 60)
        reached = ", ".join(f"L{k} at {v} min" for k, v in sorted(s.get("reached", {}).items())) or "none yet"
        print(f"{mins} of {s['minutes']} minutes used ({max(0, s['minutes'] - mins)} left) · showing level {s['unlocked']} · passed: {reached}")
    elif a.cmd == "done":
        lvl = highest_level(a.workspace)
        s = session(a.workspace)
        if a.minutes is None:
            a.minutes = round((_dt.now() - _dt.fromisoformat(s["started"])).total_seconds() / 60) if s else 0
        if s.get("reached"):
            a.notes = (a.notes + " · " if a.notes else "") + "levels at " + ", ".join(f"L{k} {v}m" for k, v in sorted(s["reached"].items()))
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
