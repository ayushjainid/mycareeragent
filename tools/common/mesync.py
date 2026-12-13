#!/usr/bin/env python3
"""Keep your private me/ folder somewhere permanent: its own private git repo, or a packed backup.

    python tools/common/mesync.py status
    python tools/common/mesync.py init --remote https://github.com/<you>/mycareeragent-me.git
    python tools/common/mesync.py pull                 at the start of a session
    python tools/common/mesync.py save [-m "message"]  after anything changes me/
    python tools/common/mesync.py pack [--out me-backup.tar.gz]     for a Drive backup
    python tools/common/mesync.py unpack me-backup.tar.gz [--force]

me/ is gitignored in the public framework repo, so it can be its own git repo inside the checkout,
pointed at a PRIVATE remote. `init` refuses a remote it can see is the public framework repo.
`save` commits, rebases on the remote and pushes; it never force-pushes.
"""
from __future__ import annotations

import argparse
import io
import subprocess
import sys
import tarfile
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common.paths import me_dir  # noqa: E402

PUBLIC = "mycareeragent"  # the framework repo's name; me/ must never point at it
SKIP = {".git", "__pycache__", "out", "node_modules"}


def git(me: Path, *args: str, check: bool = True) -> str:
    r = subprocess.run(["git", "-C", str(me), *args], capture_output=True, text=True)
    if check and r.returncode:
        raise SystemExit(f"git {' '.join(args)}: {r.stderr.strip() or r.stdout.strip()}")
    return r.stdout.strip()


def is_repo(me: Path) -> bool:
    return (me / ".git").exists()


def remote(me: Path) -> str:
    return git(me, "remote", "get-url", "origin", check=False) if is_repo(me) else ""


def status(me: Path) -> dict:
    if not me.exists():
        return {"me": str(me), "exists": False}
    out = {"me": str(me), "exists": True, "repo": is_repo(me), "remote": remote(me)}
    if out["repo"]:
        out["changes"] = len([l for l in git(me, "status", "--porcelain").splitlines() if l.strip()])
        out["last_commit"] = git(me, "log", "-1", "--format=%cs %s", check=False)
    return out


def check_remote(url: str) -> None:
    tail = url.rstrip("/").removesuffix(".git").rsplit("/", 1)[-1]
    if tail == PUBLIC:
        raise SystemExit("That's the public framework repo. me/ needs a separate PRIVATE repo, e.g. mycareeragent-me.")


def init(me: Path, url: str, branch: str = "main") -> None:
    check_remote(url)
    if not is_repo(me):
        git(me, "init", "-q", "-b", branch)
    gi = me / ".gitignore"
    if not gi.exists():
        gi.write_text("out/\n__pycache__/\n*.pyc\n.DS_Store\n")
    if remote(me):
        git(me, "remote", "set-url", "origin", url)
    else:
        git(me, "remote", "add", "origin", url)
    git(me, "add", "-A")
    if git(me, "status", "--porcelain"):
        git(me, "commit", "-q", "-m", "My Career Agent data")
    # An empty new repo has nothing to pull; a repo with history gets rebased onto.
    if git(me, "ls-remote", "--heads", "origin", branch, check=False):
        git(me, "pull", "-q", "--rebase", "origin", branch)
    git(me, "push", "-q", "-u", "origin", branch)


def save(me: Path, msg: str) -> str:
    if not is_repo(me):
        return "me/ isn't a git repo yet: run `mesync.py init --remote <private repo url>` (or `pack` for a Drive backup)"
    check_remote(remote(me))
    git(me, "add", "-A")
    changed = bool(git(me, "status", "--porcelain"))
    if changed:
        git(me, "commit", "-q", "-m", msg)
    if remote(me):
        git(me, "pull", "-q", "--rebase", "--autostash")
        git(me, "push", "-q")
    return "saved" if changed else "nothing to save"


def pack(me: Path, out: Path) -> Path:
    with tarfile.open(out, "w:gz") as t:
        for p in sorted(me.rglob("*")):
            if p.is_file() and not (set(p.relative_to(me).parts) & SKIP):
                t.add(p, arcname=str(Path("me") / p.relative_to(me)))
    return out


def unpack(archive: Path, me: Path, force: bool = False) -> int:
    if me.exists() and any(me.iterdir()) and not force:
        raise SystemExit(f"{me} isn't empty; pass --force to overwrite files from the backup")
    n = 0
    with tarfile.open(archive, "r:gz") as t:
        for m in t.getmembers():
            parts = Path(m.name).parts
            if not m.isfile() or parts[0] != "me" or ".." in parts:
                continue  # only plain files under me/, nothing that escapes it
            dest = me.joinpath(*parts[1:])
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(t.extractfile(m).read())
            n += 1
    return n


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--me", type=Path, default=me_dir())
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    i = sub.add_parser("init"); i.add_argument("--remote", required=True); i.add_argument("--branch", default="main")
    sub.add_parser("pull")
    s = sub.add_parser("save"); s.add_argument("-m", "--message", default=f"Update {datetime.now():%Y-%m-%d %H:%M}")
    p = sub.add_parser("pack"); p.add_argument("--out", type=Path, default=Path(f"me-backup-{datetime.now():%Y%m%d}.tar.gz"))
    u = sub.add_parser("unpack"); u.add_argument("archive", type=Path); u.add_argument("--force", action="store_true")
    a = ap.parse_args(argv)
    if a.cmd == "status":
        print(status(a.me))
    elif a.cmd == "init":
        init(a.me, a.remote, a.branch)
        print(f"me/ now syncs to {a.remote}")
    elif a.cmd == "pull":
        if is_repo(a.me) and remote(a.me):
            git(a.me, "pull", "-q", "--rebase", "--autostash")
            print("pulled")
        else:
            print("no remote for me/ yet")
    elif a.cmd == "save":
        print(save(a.me, a.message))
    elif a.cmd == "pack":
        print(pack(a.me, a.out))
    else:
        print(f"restored {unpack(a.archive, a.me, a.force)} files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
