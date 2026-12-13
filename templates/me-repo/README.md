# My Career Agent: private data

This **private** repo holds one person's `me/` folder for [My Career Agent](https://github.com/ayushjainid/mycareeragent):
CV, answer bank, preferences, tracker, stories and job-search state. Never make it public.

- **In a Claude session**, the framework checkout keeps this repo at `me/` and syncs it with
  `python tools/common/mesync.py pull` at the start and `mesync.py save` after changes.
- **GitHub Actions** (`.github/workflows/scout.yml`) reads the job boards on a schedule, because
  Claude's cloud sessions may not be allowed to reach them. It checks out the public framework, runs
  the job finder against this folder, and commits the results to `state/`. Claude then ranks what it
  found. Edit the `cron` lines to change the times (UTC).
- Set up by `/setup` (or `python tools/common/mesync.py init --remote <this repo's URL>`).
