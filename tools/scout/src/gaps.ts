// Skill-gap heatmap: across many postings, which skills come up, how often, in which role families,
// and whether the user's CV shows them. Deterministic: the same dictionary as the requirement extractor.

import { findSkills, titleFamily } from "./core/index.js";

export interface PostingText { title: string; text: string; fit?: number | null }
export interface GapRow { skill: string; postings: number; share: number; strongFitShare: number | null; inCv: boolean; families: Record<string, number> }

/** The dominant role families (top N by count); everything else is "other". */
function families(postings: PostingText[], top = 5): string[] {
  const n = new Map<string, number>();
  for (const p of postings) { const f = titleFamily(p.title) || "other"; n.set(f, (n.get(f) ?? 0) + 1); }
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(([f]) => f);
}

export function skillGaps(postings: PostingText[], cvText: string, minPostings = 2): { rows: GapRow[]; families: string[]; total: number } {
  const cv = new Set(findSkills(cvText).map((s) => s.toLowerCase()));
  const fams = families(postings);
  const strong = postings.filter((p) => (p.fit ?? 0) >= 75);
  const counts = new Map<string, { n: number; strong: number; fam: Record<string, number> }>();
  for (const p of postings) {
    const fam = fams.includes(titleFamily(p.title)) ? titleFamily(p.title) : "other";
    for (const s of new Set(findSkills(`${p.title}\n${p.text}`).map((x) => x.toLowerCase()))) {
      const c = counts.get(s) ?? { n: 0, strong: 0, fam: {} };
      c.n++;
      if ((p.fit ?? 0) >= 75) c.strong++;
      c.fam[fam] = (c.fam[fam] ?? 0) + 1;
      counts.set(s, c);
    }
  }
  const rows = [...counts.entries()]
    .filter(([, c]) => c.n >= minPostings)
    .map(([skill, c]) => ({ skill, postings: c.n, share: c.n / postings.length, strongFitShare: strong.length ? c.strong / strong.length : null, inCv: cv.has(skill), families: c.fam }))
    .sort((a, b) => Number(a.inCv) - Number(b.inCv) || b.postings - a.postings);
  return { rows, families: [...fams, "other"], total: postings.length };
}

/** Markdown heatmap: one row per skill, a block-shade cell per family. */
export function gapMarkdown(r: ReturnType<typeof skillGaps>, limit = 25): string {
  const shade = (x: number) => (x >= 0.6 ? "█" : x >= 0.35 ? "▓" : x >= 0.15 ? "▒" : x > 0 ? "░" : "·");
  const famTotals: Record<string, number> = {};
  for (const row of r.rows) for (const [f, n] of Object.entries(row.families)) famTotals[f] = Math.max(famTotals[f] ?? 0, n);
  const head = `| Skill | In CV | Postings | ${r.families.join(" | ")} |\n|---|---|---|${r.families.map(() => "---").join("|")}|`;
  const lines = r.rows.slice(0, limit).map((row) =>
    `| ${row.skill} | ${row.inCv ? "yes" : "**no**"} | ${row.postings} (${Math.round(row.share * 100)}%) | ${r.families.map((f) => shade((row.families[f] ?? 0) / Math.max(1, famTotals[f] ?? 1))).join(" | ")} |`);
  return [`${r.total} postings. Shade = how often the skill appears within that role family (█ most, · never).`, "", head, ...lines].join("\n");
}
