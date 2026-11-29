"""Where the framework and the user's data live.

FRAMEWORK is this repo (or the installed plugin). The user's folder (`me/`) is found, in order:
  1. $CAREER_AGENT_ME, if set;
  2. ./me in the current directory (the plugin install: you run Claude in your own project folder);
  3. me/ inside the framework (the template-repo install).
When neither exists yet, ./me is where /setup creates it.
"""
from __future__ import annotations

import os
from pathlib import Path

FRAMEWORK = Path(__file__).resolve().parents[2]


def me_dir() -> Path:
    env = os.environ.get("CAREER_AGENT_ME")
    if env:
        return Path(env).expanduser().resolve()
    here = Path.cwd() / "me"
    if here.exists():
        return here.resolve()
    inside = FRAMEWORK / "me"
    if inside.exists():
        return inside
    return here
