---
description: Keep your private me/ folder safe — sync it to your private GitHub repo, or make a backup for Drive
argument-hint: "status | init <repo url> | save | pull | backup"
---

# /sync

`me/` is never committed to the public framework repo. It needs its own private home, or it lives only on
one machine or one session.

- **Private repo (recommended):** the user creates an empty **private** repo (e.g. `mycareeragent-me`). Then
  `python3 ${CLAUDE_PLUGIN_ROOT}/tools/common/mesync.py init --remote https://github.com/<user>/mycareeragent-me.git` (it refuses
  the public framework repo). Copy `templates/me-repo/README.md`, `.gitignore` and `.github/workflows/scout.yml`
  into `me/` and save: the workflow reads job boards on a schedule and commits results to `state/`.
- **Every session:** `mesync.py pull` at the start, `mesync.py save -m "<what changed>"` after changes.
- **Backup:** `mesync.py pack --out <file>.tar.gz`, then upload it to the user's Google Drive (private) if
  connected. Restore with `mesync.py unpack <file> --force`.
