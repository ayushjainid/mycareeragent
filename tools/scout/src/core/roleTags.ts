/**
 * What a posting says about the shape of the job, beyond the title: travel, office days, how much of it is
 * data plumbing vs AI application work, sales quota, and how customer-facing it is. Evidence only: each
 * tag carries the line it came from, and /rank decides what it means for this person.
 */
import families from "../../../../data/title_families.json";

export interface RoleTags {
  travelPct: number | null;
  travelLine: string | null;
  officeDays: number | null;
  officeLine: string | null;
  /** Share of "data plumbing" words among plumbing + AI-application words (0..1), null when neither appears. */
  dataPlumbing: number | null;
  quota: string | null;
  customerFacing: "high" | "some" | "low";
}

const FAMILIES: Array<[string, RegExp]> = (families as unknown as { families: [string, string][] }).families.map(([n, re]) => [n, new RegExp(re, "i")]);

/** The kind of role (forward-deployed, solutions, ml-ai, data, software, …) or "other", from data/title_families.json. */
export function roleKind(title: string): string {
  for (const [n, re] of FAMILIES) if (re.test(title)) return n;
  return "other";
}

function lineOf(text: string, idx: number): string {
  const start = Math.max(text.lastIndexOf("\n", idx) + 1, idx - 160);
  const endNl = text.indexOf("\n", idx);
  const end = Math.min(endNl === -1 ? text.length : endNl, idx + 200);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };

const PLUMBING = /\b(etl|elt|data pipelines?|pipelines?|data warehouse|warehousing|data migration|migrations?|data integration|ingestion|data modell?ing|schema|sql|dbt|airflow|spark|kafka|data quality|data cleaning|data wrangling|connectors?)\b/gi;
const AI_APP = /\b(llms?|large language models?|agents?|agentic|rag|retrieval|prompt(ing| engineering)?|fine-?tun(e|ing)|evals?|evaluations?|generative ai|genai|copilots?|ai applications?|model deployment|inference)\b/gi;

export function roleTags(text: string): RoleTags {
  const t = text ?? "";
  let travelPct: number | null = null, travelLine: string | null = null;
  // "travel up to 50%", "50% travel", "travel 25-50% of the time"
  const travelRes = [/travel[^.\n%]{0,40}?(\d{1,3})\s*(?:-|–|to)\s*(\d{1,3})\s*%/i, /travel[^.\n%]{0,40}?(\d{1,3})\s*%/i, /(\d{1,3})\s*%\s*(?:of the time\s*)?(?:domestic |international |client |customer )?travel/i];
  for (const re of travelRes) {
    const m = re.exec(t);
    if (m) { travelPct = Math.max(...m.slice(1).filter(Boolean).map(Number)); travelLine = lineOf(t, m.index); break; }
  }
  if (travelPct === null) {
    const m = /\b(extensive|frequent|significant|heavy) travel|travel (extensively|frequently|regularly)|on-?site with customers? (most|several days)/i.exec(t);
    if (m) { travelPct = 50; travelLine = lineOf(t, m.index); }
  }
  let officeDays: number | null = null, officeLine: string | null = null;
  const om = /(\d|one|two|three|four|five)\s*(?:\+\s*)?days?\s*(?:a|per|each)?\s*week\s*(?:in|at|from)?\s*(?:the|our)?\s*(?:office|on-?site|in person)/i.exec(t)
    ?? /(?:in (?:the )?office|on-?site|in person)\s*(\d|one|two|three|four|five)\s*days?/i.exec(t);
  if (om) { const v = om[1]!.toLowerCase(); officeDays = WORD_NUM[v] ?? Number(v); officeLine = lineOf(t, om.index); }
  else {
    const full = /\b(fully on-?site|five days a week in (the )?office|100% (on-?site|in office))\b/i.exec(t);
    if (full) { officeDays = 5; officeLine = lineOf(t, full.index); }
  }
  const p = (t.match(PLUMBING) ?? []).length, a = (t.match(AI_APP) ?? []).length;
  const dataPlumbing = p + a >= 3 ? Math.round((p / (p + a)) * 100) / 100 : null;
  const q = /\b(quota[- ]carrying|carry(ing)? a quota|sales quota|quota attainment|on-target earnings|\bote\b|commission)\b/i.exec(t);
  const cf = (t.match(/\b(customers?|clients?|stakeholders?|on-?site with|executive|workshops?|discovery calls?|pre-?sales|demos?)\b/gi) ?? []).length;
  return { travelPct, travelLine, officeDays, officeLine, dataPlumbing, quota: q ? lineOf(t, q.index) : null,
    customerFacing: cf >= 8 ? "high" : cf >= 3 ? "some" : "low" };
}
