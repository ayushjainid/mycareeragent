---
description: Reply to an interview scheduling request with times that work, from your Google Calendar — drafted in Gmail, never sent
argument-hint: "<company or email thread>"
---

# /schedule

Needs the Google Calendar connector (and Gmail for the reply). Work hours, protected blocks and time
zone come from `me/config.yaml` → `schedule.interviews` (ask once and save:
`{ time_zone: America/New_York, earliest: "09:30", latest: "17:30", avoid: ["Mon 10:00-11:00"], buffer_minutes: 15, max_per_day: 2 }`).

1. Read the request (email thread or pasted): the round, length, interviewer time zone, the window
   they offered, and any scheduling link. A scheduling link (Calendly, GoodTime, Gem) needs the user to
   pick a slot: suggest which ones from the calendar, and stop.
2. Find slots: list the user's events in the window, then propose three options on different days,
   respecting earliest/latest, buffers, `avoid` blocks and `max_per_day`. Prefer mornings in the
   user's zone unless they said otherwise. Show each time in both zones.
3. Draft the reply in the thread as a **Gmail draft** (writing.md): thanks, the three options, the
   user's time zone, a phone number only if the request asked for it. Never send.
4. When the user confirms a time is booked: tracker Next action = the round and its date
   (tracker.md), and offer `/interview <company> <round>` prep.
5. Calendar: `python3 ${CLAUDE_PLUGIN_ROOT}/tools/insights/calendar_plan.py <key> --round <round> --start <local datetime> --minutes <n>`
   gives three events (the interview, a prep block the evening before with the `/dayof` sheet, and a
   notes-and-thank-yous block after). Ask once, then create them with Google Calendar; never move
   or delete existing events. Prep time: `me/config.yaml` → `schedule.prep`.
