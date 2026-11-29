// scout: the deterministic half of job search. Fetches postings (company boards + freehire), applies
// the hard filters and gates, drops what the user has already seen, scores what's left, and writes
// candidates for /rank. Claude does the judgement; this does the fetching and counting.
//
//   node tools/scout/dist/scout.mjs run      [--me me] [--days 3] [--limit 60] [--no-boards] [--no-freehire]
//   node tools/scout/dist/scout.mjs board    <vendor:board>            probe one board
//   node tools/scout/dist/scout.mjs guard    <file|->                  clean a posting, report hidden/injected text
//   node tools/scout/dist/scout.mjs sponsor  <employer name> [--country US]
//   node tools/scout/dist/scout.mjs mark     <key> <status> [--score N] [--note text]   record a /rank decision
//   node tools/scout/dist/scout.mjs fetch    <url>                     one posting page as clean text (robots.txt honoured)

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import {
  eligibilityGate, guardPosting, inferCountry, languageGate, normalizeCompanyName, postingSignals,
  type DeclaredLanguage, type GateResult, type NormalizedJob, type WorkAuthStatus,
} from "./core/index.js";
import { fetchAny } from "./ats/adapters.js";
import { searchFreehire } from "./freehire.js";
import { politeFetch } from "./lib/robots.js";
import { jobPostingsIn } from "./ats/feeds.js";

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), "../../..");
const [cmd, ...rest] = process.argv.slice(2);
const flag = (name: string) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
const has = (name: string) => rest.includes(`--${name}`);
const VALUE_FLAGS = new Set(["--me", "--days", "--limit", "--out", "--score", "--note", "--country"]);
const positional = rest.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.has(rest[i - 1] ?? ""));

// ------------------------------------------------------------------ data files

interface Prefs {
  roles: string[]; seniority?: string[]; exclude_titles?: string[]; countries: string[]; cities?: string[];
  remote?: "required" | "preferred" | "any" | "onsite-ok"; pay?: { currency?: string; base_min?: number; total_target?: number };
  needs_sponsorship?: boolean; min_sponsor_filings?: number; work_status?: WorkAuthStatus;
  languages?: Array<{ language: string; level: string }>;
  companies?: { prefer?: string[]; avoid?: string[] }; sources?: { freehire?: boolean; boards?: boolean; days?: number };
}

function readCsv(path: string): Array<Record<string, string>> {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, "utf8").split(/\r?\n/).filter((l) => l.trim());
  const split = (l: string) => {
    const out: string[] = []; let cur = "", q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i]!;
      if (q) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c;
    }
    out.push(cur);
    return out;
  };
  const head = split(lines[0] ?? "");
  return lines.slice(1).map((l) => Object.fromEntries(split(l).map((v, i) => [head[i] ?? `c${i}`, v])));
}

const meDir = resolve(flag("me") ?? join(ROOT, "me"));
const statePath = join(meDir, "state", "seen.json");
type Seen = Record<string, { first: string; status: string; score?: number; note?: string; title: string; company: string; url: string | null }>;
const loadSeen = (): Seen => (existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) as Seen : {});
const saveSeen = (s: Seen) => { mkdirSync(dirname(statePath), { recursive: true }); writeFileSync(statePath, JSON.stringify(s, null, 1)); };

/** Same job, any source: company + title slug (as ai-job-search's job_key). */
export const jobKey = (company: string, title: string) =>
  `${normalizeCompanyName(company).toLowerCase().replace(/ /g, "-")}__${title.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

let sponsorCache: Map<string, number> | null = null;
function sponsorFilings(company: string, country = "US"): number | null {
  if (!sponsorCache) {
    sponsorCache = new Map();
    for (const r of readCsv(join(ROOT, "data", "sponsors", "sponsors.csv"))) sponsorCache.set(`${r.country}|${r.employer_norm}`, Number(r.filings) || 0);
  }
  if (!sponsorCache.size) return null;
  const norm = normalizeCompanyName(company);
  const exact = sponsorCache.get(`${country}|${norm}`);
  if (exact !== undefined) return exact;
  // "AMAZON" also matches "AMAZON WEB SERVICES": sum the entities that start with the name.
  let sum = 0, any = false;
  for (const [k, v] of sponsorCache) if (k.startsWith(`${country}|${norm} `)) { sum += v; any = true; }
  return any ? sum : 0;
}

// ------------------------------------------------------------------ scoring

interface Candidate {
  key: string; title: string; company: string; location: string | null; country: string | null; remote: string;
  url: string | null; postedAt: string | null; pay: NormalizedJob["pay"]; source: string;
  sponsorFilings: number | null; gates: { verdict: string; notes: string[] }; prescore: number; why: string[];
  description: string;
}

function words(s: string) { return new Set(s.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length > 1)); }

function prescore(c: Omit<Candidate, "prescore" | "why">, p: Prefs): { score: number; why: string[] } {
  const why: string[] = [];
  let s = 0;
  const t = c.title.toLowerCase();
  const best = Math.max(0, ...p.roles.map((r, i) => {
    const rw = words(r); const tw = words(t);
    const hit = [...rw].filter((w) => tw.has(w)).length / Math.max(1, rw.size);
    return hit * (1 - i * 0.05);
  }));
  s += best * 40; if (best >= 0.99) why.push("title matches a target role");
  if (p.seniority?.some((x) => t.includes(x.toLowerCase()))) { s += 10; why.push("seniority matches"); }
  const age = c.postedAt ? (Date.now() - Date.parse(c.postedAt)) / 864e5 : 14;
  s += Math.max(0, 10 - age); // fresher is better
  if (c.remote === "remote") { s += p.remote === "required" || p.remote === "preferred" ? 12 : 4; why.push("remote"); }
  if (c.pay?.max && p.pay?.base_min) {
    if (c.pay.max >= (p.pay.total_target ?? p.pay.base_min)) { s += 12; why.push(`pay up to ${c.pay.max.toLocaleString()}`); }
    else if (c.pay.max >= p.pay.base_min) s += 6;
  }
  if (c.sponsorFilings) { s += Math.min(12, Math.log10(1 + c.sponsorFilings) * 4); why.push(`${c.sponsorFilings} sponsor filings (${c.country ?? "?"})`); }
  if (p.companies?.prefer?.some((x) => normalizeCompanyName(x) === normalizeCompanyName(c.company))) { s += 15; why.push("preferred company"); }
  if (c.gates.verdict === "FLAG") { s -= 8; why.push("gate flag: check"); }
  return { score: Math.round(s), why };
}

// ------------------------------------------------------------------ run

async function run() {
  const prefsPath = join(meDir, "preferences.yaml");
  if (!existsSync(prefsPath)) { console.error(`No ${prefsPath}: run /setup first.`); process.exit(2); }
  const p = parseYaml(readFileSync(prefsPath, "utf8")) as Prefs;
  const days = Number(flag("days") ?? p.sources?.days ?? 3);
  const limit = Number(flag("limit") ?? 60);
  const countries = (p.countries ?? ["US"]).map((c) => c.toUpperCase());
  const status: WorkAuthStatus | null = p.work_status ?? (p.needs_sponsorship ? "needs_sponsorship" : null);
  const declared = (p.languages ?? []).map((l) => ({ language: l.language, level: (/native/i.test(l.level) ? "native" : /fluent|c2/i.test(l.level) ? "C2" : /c1|professional/i.test(l.level) ? "C1" : /b2|conversational/i.test(l.level) ? "B2" : /b1/i.test(l.level) ? "B1" : "A2") })) as DeclaredLanguage[];
  const avoid = new Set((p.companies?.avoid ?? []).map(normalizeCompanyName));
  const exclude = (p.exclude_titles ?? []).map((x) => x.toLowerCase());
  const seen = loadSeen();
  const f = politeFetch(fetch);
  const raw: Array<{ job: NormalizedJob; company: string; source: string; country: string | null }> = [];
  const log: string[] = [];

  if (p.sources?.boards !== false && !has("no-boards")) {
    const boards = [...readCsv(join(ROOT, "data", "companies.csv")), ...readCsv(join(meDir, "companies.csv"))].filter((b) => b.ats_vendor && b.ats_board);
    let i = 0, ok = 0, failed = 0;
    const worker = async () => {
      while (i < boards.length) {
        const b = boards[i++]!;
        try {
          const r = await fetchAny({ vendor: b.ats_vendor as never, board: b.ats_board! }, { fetcher: f, maxDetails: 40 });
          for (const j of r.jobs) raw.push({ job: j, company: b.name!, source: b.ats_vendor!, country: inferCountry(j.locationText) });
          ok++;
        } catch (e) { failed++; failures.push(`${b.name} (${b.ats_vendor}): ${reason(e)}`); }
      }
    };
    const failures: string[] = [];
    await Promise.all(Array.from({ length: 6 }, worker));
    log.push(`boards: ${ok} read, ${failed} failed, of ${boards.length}`);
    for (const x of failures.slice(0, 25)) log.push(`  ${x}`);
    if (failures.length > 25) log.push(`  …and ${failures.length - 25} more`);
  }

  if (p.sources?.freehire !== false && !has("no-freehire")) {
    for (const country of countries) for (const role of p.roles) {
      const r = await searchFreehire({ q: role, country: country.toLowerCase(), days, fetcher: f });
      for (const j of r.jobs) raw.push(j);
      log.push(`freehire ${country} "${role}": ${r.jobs.length}${r.stopped ? ` (stopped: ${r.stopped})` : ""}`);
      if (r.stopped?.includes("429")) break;
    }
  }

  const byKey = new Map<string, Candidate>();
  let dropped = { seen: 0, country: 0, title: 0, avoid: 0, gate: 0, pay: 0, sponsor: 0, remote: 0, old: 0 };
  for (const { job: j, company, source, country: c0 } of raw) {
    const key = jobKey(company, j.title);
    if (byKey.has(key)) continue;
    if (seen[key]) { dropped.seen++; continue; }
    const country = c0 ?? inferCountry(j.locationText);
    if (country && !countries.includes(country)) { dropped.country++; continue; }
    if (p.cities?.length && j.remoteType !== "remote" && !p.cities.some((c) => (j.locationText ?? "").toLowerCase().includes(c.toLowerCase()))) { dropped.country++; continue; }
    const t = j.title.toLowerCase();
    if (exclude.some((x) => t.includes(x))) { dropped.title++; continue; }
    if (!p.roles.some((r) => [...words(r)].some((w) => w.length > 2 && words(t).has(w)))) { dropped.title++; continue; }
    if (avoid.has(normalizeCompanyName(company))) { dropped.avoid++; continue; }
    if (p.remote === "required" && j.remoteType !== "remote") { dropped.remote++; continue; }
    if (j.postedAt && (Date.now() - Date.parse(j.postedAt)) / 864e5 > Math.max(days, 1) + 30) { dropped.old++; continue; }
    if (j.pay?.max && p.pay?.base_min && (j.pay.currency ?? p.pay.currency) === (p.pay.currency ?? "USD") && j.pay.max < p.pay.base_min * 0.9) { dropped.pay++; continue; }
    const text = j.descriptionText ?? "";
    const gates: GateResult[] = [eligibilityGate(postingSignals(text), status)];
    if (declared.length) gates.push(languageGate(text, declared));
    const verdict = gates.some((g) => g.verdict === "FAIL") ? "FAIL" : gates.some((g) => g.verdict === "FLAG") ? "FLAG" : "PASS";
    const notes = gates.flatMap((g) => g.notes);
    if (verdict === "FAIL") { dropped.gate++; seen[key] = { first: new Date().toISOString(), status: "gate-fail", note: notes.join(" | ").slice(0, 300), title: j.title, company, url: j.applyUrl }; continue; }
    const filings = country === "US" || !country ? sponsorFilings(company, "US") : sponsorFilings(company, country);
    if (p.needs_sponsorship && (p.min_sponsor_filings ?? 0) > 0 && filings !== null && filings < (p.min_sponsor_filings ?? 0) && (country ?? "US") === "US") { dropped.sponsor++; continue; }
    const base = { key, title: j.title, company, location: j.locationText, country, remote: j.remoteType, url: j.applyUrl, postedAt: j.postedAt, pay: j.pay,
      source, sponsorFilings: filings, gates: { verdict, notes }, description: text.slice(0, 6000) };
    const { score, why } = prescore(base, p);
    byKey.set(key, { ...base, prescore: score, why });
  }
  const list = [...byKey.values()].sort((a, b) => b.prescore - a.prescore).slice(0, limit);
  const day = new Date().toISOString().slice(0, 10);
  const out = flag("out") ?? join(meDir, "state", `candidates-${day}.json`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ generated: new Date().toISOString(), days, log, dropped, total: byKey.size, candidates: list }, null, 1));
  // Candidates offered to /rank count as seen, so tomorrow brings only new ones.
  for (const c of list) seen[c.key] ??= { first: new Date().toISOString(), status: "candidate", title: c.title, company: c.company, url: c.url };
  saveSeen(seen);
  console.log(JSON.stringify({ wrote: out, fetched: raw.length, kept: byKey.size, offered: list.length, dropped, log }, null, 1));
}

// ------------------------------------------------------------------ small commands

async function main() {
  if (cmd === "run") return run();
  if (cmd === "board") {
    const [vendor, ...b] = (positional[0] ?? "").split(":");
    const r = await fetchAny({ vendor: vendor as never, board: b.join(":") }, { fetcher: politeFetch(fetch), maxPages: 2, maxDetails: 3 });
    return console.log(JSON.stringify({ jobs: r.jobs.length, complete: r.complete, listed: r.listed, sample: r.jobs.slice(0, 3).map((j) => ({ title: j.title, location: j.locationText, url: j.applyUrl })) }, null, 1));
  }
  if (cmd === "guard") {
    const src = positional[0] && positional[0] !== "-" ? readFileSync(positional[0], "utf8") : readFileSync(0, "utf8");
    const { text, report } = guardPosting(src);
    return console.log(JSON.stringify({ report, text }, null, 1));
  }
  if (cmd === "fetch") {
    const url = positional[0]!;
    const r = await politeFetch(fetch)(url, { headers: { "user-agent": "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)", accept: "text/html,application/json" } });
    const body = await r.text();
    const jp = jobPostingsIn(body)[0];
    const { text, report } = guardPosting(jp && typeof jp.description === "string" ? `<h1>${jp.title ?? ""}</h1>${jp.description}` : body);
    return console.log(JSON.stringify({ status: r.status, structured: !!jp, title: jp?.title ?? null, report, text: text.slice(0, 20000) }, null, 1));
  }
  if (cmd === "sponsor") {
    const name = positional.join(" ");
    return console.log(JSON.stringify({ employer: name, norm: normalizeCompanyName(name), filings: sponsorFilings(name, (flag("country") ?? "US").toUpperCase()) }));
  }
  if (cmd === "mark") {
    const [key, status] = positional;
    const s = loadSeen();
    if (!key || !status) { console.error("usage: mark <key> <status> [--score N] [--note text]"); process.exit(2); }
    s[key] = { ...(s[key] ?? { first: new Date().toISOString(), title: "", company: "", url: null }), status, score: flag("score") ? Number(flag("score")) : s[key]?.score, note: flag("note") ?? s[key]?.note };
    saveSeen(s);
    return console.log(JSON.stringify({ key, ...s[key] }));
  }
  console.error("commands: run | board | guard | fetch | sponsor | mark   (see the header of tools/scout/src/cli.ts)");
  process.exit(2);
}

function reason(e: unknown): string {
  const err = e as Error & { cause?: { code?: string } };
  return `${err.name && err.name !== "Error" ? err.name + ": " : ""}${err.message ?? String(e)}${err.cause?.code ? ` (${err.cause.code})` : ""}`.slice(0, 200);
}

main().catch((e) => {
  console.error(`scout: ${reason(e)}`);
  if (process.env.SCOUT_DEBUG) console.error(e);
  process.exit(1);
});
