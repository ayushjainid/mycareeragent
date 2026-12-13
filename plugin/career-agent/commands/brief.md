---
description: The daily phone brief — today's interviews, replies you owe, deadlines, follow-ups and the top new roles, in one notification
argument-hint: ""
---

# /brief

Usually a scheduled task each morning (time in `me/config.yaml` → `schedule.daily_brief`).

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/common/mesync.py pull`, then optionally `/replies` to refresh what's waiting.
2. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/brief.py --json` → `push` (one short line) and `markdown`.
3. Send `push` as a phone notification (PushNotification; else SendUserMessage) and give the markdown
   version in the reply. Nothing else: no extra commentary.
