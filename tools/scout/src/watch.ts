// Watchlist: a short list of target companies checked often, with an alert the first time a matching
// role appears. Cheaper and faster than a full /scout, so it can run several times a day.
//
// me/watchlist.yaml:
//   roles: [forward deployed, applied ai, solutions architect]   # any of these phrases in the title
//   exclude: [intern, manager]                                   # none of these
//   countries: [US]                                              # remote roles always pass
//   companies:
//     - { name: Anthropic, board: "greenhouse:anthropic", tier: 1, feeds: ["https://…/rss.xml"] }

import { fetchAny } from "./ats/adapters.js";
import { inferCountry, type NormalizedJob } from "./core/index.js";
import { politeFetch } from "./lib/robots.js";
import { baseFetch, jobKey, readJson, reason, statePath, today, writeJson } from "./shared.js";

export interface WatchCompany { name: string; board?: string; tier?: number; feeds?: string[]; notes?: string }
export interface Watchlist { roles: string[]; exclude?: string[]; countries?: string[]; companies: WatchCompany[] }

export interface Alert { key: string; company: string; tier: number | null; title: string; location: string | null; remote: string; url: string | null; postedAt: string | null; found: string }

/** Whether a title matches the watchlist's role phrases (all words of any phrase) and none of the excludes. */
export function titleMatches(title: string, roles: string[], exclude: string[] = []): boolean {
  const t = ` ${title.toLowerCase().replace(/[^a-z0-9+#]+/g, " ")} `;
  if (exclude.some((x) => t.includes(` ${x.toLowerCase()} `))) return false;
  return roles.some((r) => r.toLowerCase().split(/\s+/).filter(Boolean).every((w) => t.includes(` ${w} `) || t.includes(` ${w}s `)));
}

export function placeMatches(job: Pick<NormalizedJob, "locationText" | "remoteType">, countries: string[] | undefined): boolean {
  if (!countries?.length) return true;
  const c = inferCountry(job.locationText);
  if (!c) return job.remoteType === "remote" || !job.locationText;
  return countries.map((x) => x.toUpperCase().replace(/^UK$/, "GB")).includes(c);
}

/** New matching jobs: those whose key isn't in `known`. Pure, for tests. */
export function newMatches(company: WatchCompany, jobs: NormalizedJob[], w: Watchlist, known: Set<string>, now = new Date()): Alert[] {
  const out: Alert[] = [];
  for (const j of jobs) {
    if (!titleMatches(j.title, w.roles, w.exclude) || !placeMatches(j, w.countries)) continue;
    const key = jobKey(company.name, j.title);
    if (known.has(key)) continue;
    known.add(key);
    out.push({ key, company: company.name, tier: company.tier ?? null, title: j.title, location: j.locationText, remote: j.remoteType,
      url: j.applyUrl, postedAt: j.postedAt, found: now.toISOString() });
  }
  return out;
}

export async function runWatch(w: Watchlist, opts: { first?: boolean } = {}) {
  const statePathWatch = statePath("watch.json");
  const state = readJson<{ known: string[]; runs: number }>(statePathWatch, { known: [], runs: 0 });
  const known = new Set(state.known);
  const firstRun = opts.first ?? state.runs === 0;
  const f = politeFetch(baseFetch);
  const alerts: Alert[] = [];
  const log: string[] = [];
  for (const c of w.companies) {
    if (!c.board) { log.push(`${c.name}: no board set (add board: vendor:board)`); continue; }
    const [vendor, ...b] = c.board.split(":");
    try {
      const r = await fetchAny({ vendor: vendor as never, board: b.join(":") }, { fetcher: f, maxDetails: 25 });
      const found = newMatches(c, r.jobs, w, known);
      alerts.push(...found);
      log.push(`${c.name}: ${r.jobs.length} open, ${found.length} new match${found.length === 1 ? "" : "es"}`);
    } catch (e) {
      log.push(`${c.name}: ${reason(e)}`);
    }
  }
  writeJson(statePathWatch, { known: [...known], runs: state.runs + 1, last: new Date().toISOString() });
  // The first run only learns what's already open; alerting on all of it would be noise.
  const fresh = firstRun ? [] : alerts;
  if (fresh.length) {
    const path = statePath(`alerts-${today()}.json`);
    const prior = readJson<Alert[]>(path, []);
    writeJson(path, [...prior, ...fresh]);
  }
  return { firstRun, baseline: firstRun ? alerts.length : 0, alerts: fresh, log };
}
