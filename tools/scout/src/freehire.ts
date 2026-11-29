// freehire.me: an open-source tech-job aggregator with a public, unauthenticated JSON API that its
// robots.txt invites bots to use (https://freehire.me/docs/api). It covers many employers whose own
// sites can't be read politely (Workday tenants, bot-protected career sites, LinkedIn-listed jobs).

import { parsePayFromText, type NormalizedJob, type RemoteType } from "./core/index.js";
import { guardedDescription } from "./lib/html.js";

export const FREEHIRE_API = process.env.FREEHIRE_API_URL ?? "https://freehire.me";
const UA = { "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)", accept: "application/json" };
const PLACE: Record<string, string> = { us: "United States", gb: "United Kingdom", ie: "Ireland", ca: "Canada", it: "Italy" };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

export interface FreehireJob { job: NormalizedJob; company: string; source: string; country: string | null }

export function parseFreehire(j: unknown): FreehireJob | null {
  if (!isObj(j)) return null;
  const slug = str(j.public_slug), title = str(j.title), company = str(j.company);
  if (!slug || !title || !company || str(j.closed_at)) return null;
  const countries = Array.isArray(j.countries) ? j.countries.filter((c): c is string => typeof c === "string") : [];
  const country = countries.find((c) => PLACE[c]) ?? null;
  const loc = str(j.location);
  const locationText = country ? (loc && !new RegExp(PLACE[country]!, "i").test(loc) ? `${loc}, ${PLACE[country]}` : loc ?? PLACE[country]!) : loc;
  const { text, integrity } = guardedDescription([{ html: str(j.description) }]);
  const mode = str((j.enrichment as Obj | undefined)?.work_mode) ?? str(j.work_mode);
  const remote: RemoteType = mode === "remote" || mode === "hybrid" || mode === "onsite" ? mode : /\bremote\b/i.test(loc ?? "") ? "remote" : "unknown";
  return {
    company, source: str(j.source) ?? "", country: country ? country.toUpperCase() : null,
    job: { atsVendor: "freehire", atsJobId: slug, title, locationText, remoteType: remote, pay: parsePayFromText(text),
      postedAt: str(j.posted_at), applyUrl: str(j.url) ?? `${FREEHIRE_API}/jobs/${slug}`, descriptionText: text, integrity },
  };
}

/** One search: a query in one country, posted in the last `days`, up to `maxPages` pages of 100. */
export async function searchFreehire(opts: { q: string; country: string; days: number; maxPages?: number; fetcher?: typeof fetch; gapMs?: number }): Promise<{ jobs: FreehireJob[]; stopped: string | null }> {
  const f = opts.fetcher ?? fetch;
  const out: FreehireJob[] = [];
  for (let page = 0, offset = 0; page < (opts.maxPages ?? 3); page++) {
    const url = `${FREEHIRE_API}/api/v1/agent/jobs/search?q=${encodeURIComponent(opts.q)}&countries=${opts.country}&posted_within_days=${opts.days}&limit=100&offset=${offset}&description_format=html`;
    let r: Response;
    try { r = await f(url, { headers: UA }); } catch (e) { return { jobs: out, stopped: (e as Error).message }; }
    if (!r.ok) {
      await r.body?.cancel().catch(() => {});
      return { jobs: out, stopped: `HTTP ${r.status}` };
    }
    const body = (await r.json()) as unknown;
    const list = isObj(body) && Array.isArray(body.data) ? body.data : [];
    for (const j of list) { const p = parseFreehire(j); if (p) out.push(p); }
    offset += list.length;
    if (list.length < 100) break;
    await new Promise((res) => setTimeout(res, opts.gapMs ?? 1000));
  }
  return { jobs: out, stopped: null };
}
