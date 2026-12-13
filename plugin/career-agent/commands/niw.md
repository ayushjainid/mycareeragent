---
description: NIW evidence builder — what you have for each prong of an EB-2 National Interest Waiver, what's missing, and which job-search work also counts
argument-hint: "status | add | citations"
---

# /niw

Planning help, not legal advice; an immigration attorney should review the petition.

1. `python3 ${CLAUDE_PLUGIN_ROOT}/tools/visa/niw.py status` reads `me/niw.yaml` (template `${CLAUDE_PLUGIN_ROOT}/me.example/niw.yaml`): the proposed
   endeavor, exhibits by prong, letters (independent or not) and publications.
2. It suggests published job-search work (posts from `/footprint`, public proof projects) as exhibits.
   Add the real ones: `niw.py add --title "…" --prong 2 --kind adoption --status in-hand --url …`.
3. Citations: `niw.py citations --fetch` (OpenAlex, by DOI; the weekly GitHub Actions run does it if the
   session can't reach the web). Keep printouts of citing papers for the petition.
4. Work on the gaps it lists, highest first: the endeavor statement (specific, beyond one employer),
   independent recommenders, adoption evidence. Tie the endeavor to the job search: an FDE / applied-AI
   role should fit inside it.
5. Never write a recommendation letter as if from someone else; Claude can draft talking points the
   recommender then writes in their own words.
