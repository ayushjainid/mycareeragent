// Helpers shared by the scout subcommands: arguments, the user's folder, CSV/YAML reading, job keys.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { normalizeCompanyName } from "./core/index.js";
import { fixtureFetch } from "./fixtures.js";

export const ROOT = resolve(dirname(new URL(import.meta.url).pathname), "../../..");
export const UA = "CareerAgentBot/0.1 (+https://github.com/ayushjainid/mycareeragent)";

export const argv = process.argv.slice(2);
export const [cmd, ...rest] = argv;
export const flag = (name: string) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
export const has = (name: string) => rest.includes(`--${name}`);
const VALUE_FLAGS = new Set(["--me", "--days", "--limit", "--out", "--score", "--note", "--country", "--messages", "--google",
  "--csv", "--text", "--fixtures", "--pages", "--required", "--posting", "--companies", "--role", "--url", "--min-pages", "--max-pages", "--sender", "--linkedin", "--limit"]);
export const positional = rest.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.has(rest[i - 1] ?? ""));

/** The user's folder: --me, $CAREER_AGENT_ME, ./me (plugin install), then me/ in the framework (template install). */
/** The network, or local fixture files (--fixtures dir / SCOUT_FIXTURES) for offline mock runs. */
const fixturesDir = flag("fixtures") ?? process.env.SCOUT_FIXTURES;
export const baseFetch: typeof fetch = fixturesDir ? fixtureFetch(resolve(fixturesDir)) : fetch;

export const meDir = resolve(flag("me") ?? process.env.CAREER_AGENT_ME
  ?? (existsSync(join(process.cwd(), "me")) || !existsSync(join(ROOT, "me")) ? join(process.cwd(), "me") : join(ROOT, "me")));
export const statePath = (name: string) => join(meDir, "state", name);

export function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : fallback;
}
export function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 1));
}
export function readYaml<T>(path: string): T | null {
  return existsSync(path) ? (parseYaml(readFileSync(path, "utf8")) as T) : null;
}

/** Small RFC 4180 reader for the repo's own CSV files (quoted fields, no embedded newlines). */
export function readCsv(path: string): Array<Record<string, string>> {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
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

/** Same job, any source: company + title slug (as ai-job-search's job_key). */
export const jobKey = (company: string, title: string) =>
  `${normalizeCompanyName(company).toLowerCase().replace(/ /g, "-")}__${title.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

export type SeenEntry = {
  first: string; status: string; score?: number; note?: string; title: string; company: string; url: string | null;
  /** Last time a source listed it, how many runs listed it, and the newest posted date seen. */
  last?: string; n?: number; posted?: string | null;
};
export type Seen = Record<string, SeenEntry>;
export const loadSeen = (): Seen => readJson<Seen>(statePath("seen.json"), {});
export const saveSeen = (s: Seen) => writeJson(statePath("seen.json"), s);

/** Other names a company files under: data/companies.csv `aliases` plus data/sponsors/aliases.csv and me/companies.csv. */
let aliasCache: Map<string, string[]> | null = null;
export function companyAliases(company: string): string[] {
  if (!aliasCache) {
    aliasCache = new Map();
    const add = (name: string | undefined, alias: string | undefined) => {
      if (!name || !alias) return;
      const k = normalizeCompanyName(name);
      const list = aliasCache!.get(k) ?? [];
      for (const a of alias.split(/[;|]/).map((x) => x.trim()).filter(Boolean)) if (!list.includes(a)) list.push(a);
      aliasCache!.set(k, list);
    };
    for (const r of [...readCsv(join(ROOT, "data", "companies.csv")), ...readCsv(join(meDir, "companies.csv"))]) add(r.name, r.aliases);
    for (const r of readCsv(join(ROOT, "data", "sponsors", "aliases.csv"))) add(r.company, r.legal_name);
  }
  return aliasCache.get(normalizeCompanyName(company)) ?? [];
}

let sponsorCache: Map<string, number> | null = null;
let lastPrefixEntities = 0;
function sponsorMatch(norm: string, country: string, prefix: boolean): number | null {
  lastPrefixEntities = 0;
  const exact = sponsorCache!.get(`${country}|${norm}`);
  if (exact !== undefined) return exact;
  if (!prefix) return null;
  // "AMAZON" also matches "AMAZON WEB SERVICES" (whole words only): sum the entities that start with the name.
  // "SCALEAI" = "SCALE AI" (spacing only); "COHERE" never matches "COHERENT".
  let sum = 0, any = false;
  const flat = norm.replace(/ /g, "");
  for (const [k, v] of sponsorCache!) {
    if (!k.startsWith(`${country}|`)) continue;
    const name = k.slice(country.length + 1);
    if (name.startsWith(`${norm} `) || (flat.length >= 5 && name.replace(/ /g, "") === flat)) { sum += v; any = true; lastPrefixEntities++; }
  }
  return any ? sum : null;
}

/**
 * A company's sponsor record. `matched: false` means no employer of that name (or a known alias) is in the
 * data: that is "unknown", not "doesn't sponsor" (legal names differ, and new companies haven't filed yet).
 * When aliases are known (data/sponsors/aliases.csv, companies.csv), only those exact entities count, so
 * "Sierra" isn't summed with every company whose name starts with Sierra.
 * Returns null when there is no sponsor data at all.
 */
export function sponsorLookup(company: string, country = "US"): { filings: number; matched: boolean; via: string | null } | null {
  if (!sponsorCache) {
    sponsorCache = new Map();
    for (const r of readCsv(join(ROOT, "data", "sponsors", "sponsors.csv"))) sponsorCache.set(`${r.country}|${r.employer_norm}`, Number(r.filings) || 0);
  }
  if (!sponsorCache.size) return null;
  const aliases = companyAliases(company);
  if (aliases.length) {
    let sum = 0, via: string | null = null;
    for (const n of new Set([normalizeCompanyName(company), ...aliases.map(normalizeCompanyName)])) {
      const v = sponsorMatch(n, country, false);
      if (v !== null) { sum += v; via ??= n; }
    }
    if (via) return { filings: sum, matched: true, via };
  }
  const direct = sponsorMatch(normalizeCompanyName(company), country, true);
  // Several different entities share the name's first word(s): the sum may include unrelated companies.
  if (direct !== null) return { filings: direct, matched: true, via: lastPrefixEntities > 1 ? `${lastPrefixEntities} entities named ${normalizeCompanyName(company)}…: add the legal name to data/sponsors/aliases.csv` : null };
  return { filings: 0, matched: false, via: null };
}

/** Filings for a company (0 when unknown); see sponsorLookup to tell "none" from "not found". */
export function sponsorFilings(company: string, country = "US"): number | null {
  const r = sponsorLookup(company, country);
  return r ? r.filings : null;
}

/** A US employer's green-card (PERM) record from data/sponsors/us_perm.csv, entities summed like sponsorFilings. */
export interface PermRecord { cases: number; certified: number; medianDays: number | null; family?: { name: string; cases: number; certified: number } | null }
let permCache: Map<string, PermRecord> | null = null;
let permFamilyCache: Map<string, { cases: number; certified: number }> | null = null;
function permMatch(norm: string, prefix = true): PermRecord | null {
  const hit = permCache!.get(norm);
  if (hit) return { ...hit };
  if (!prefix) return null;
  let cases = 0, certified = 0, any = false;
  const flat = norm.replace(/ /g, "");
  for (const [k, v] of permCache!) if (k.startsWith(`${norm} `) || (flat.length >= 5 && k.replace(/ /g, "") === flat)) { cases += v.cases; certified += v.certified; any = true; }
  return any ? { cases, certified, medianDays: null } : null;
}
export function permRecord(company: string, family?: string | null): PermRecord | null {
  if (!permCache) {
    permCache = new Map();
    for (const r of readCsv(join(ROOT, "data", "sponsors", "us_perm.csv")))
      permCache.set(r.employer_norm!, { cases: Number(r.cases) || 0, certified: Number(r.certified) || 0, medianDays: r.median_days ? Number(r.median_days) : null });
  }
  if (!permCache.size) return null;
  const aliases = companyAliases(company).map(normalizeCompanyName);
  const names = [...new Set([normalizeCompanyName(company), ...aliases])];
  let rec: PermRecord | null = null;
  for (const n of names) {
    const m = permMatch(n, !aliases.length);
    if (m) rec = rec ? { cases: rec.cases + m.cases, certified: rec.certified + m.certified, medianDays: rec.medianDays ?? m.medianDays } : m;
  }
  if (!rec && aliases.length) rec = permMatch(names[0]!, true);
  rec ??= { cases: 0, certified: 0, medianDays: null };
  if (family) {
    // PERM cases for this kind of role (data/sponsors/us_perm_family.csv, built from the DOL job titles).
    if (!permFamilyCache) {
      permFamilyCache = new Map();
      for (const r of readCsv(join(ROOT, "data", "sponsors", "us_perm_family.csv")))
        permFamilyCache.set(`${r.employer_norm}|${r.family}`, { cases: Number(r.cases) || 0, certified: Number(r.certified) || 0 });
    }
    if (permFamilyCache.size) {
      let cases = 0, certified = 0;
      for (const n of names) {
        const flat = n.replace(/ /g, "");
        for (const [k, v] of permFamilyCache) {
          const [emp, fam] = k.split("|");
          if (fam === family && (emp === n || (!aliases.length && (emp!.startsWith(`${n} `) || (flat.length >= 5 && emp!.replace(/ /g, "") === flat))))) { cases += v.cases; certified += v.certified; }
        }
      }
      rec.family = { name: family, cases, certified };
    }
  }
  return rec;
}

export function reason(e: unknown): string {
  const err = e as Error & { cause?: { code?: string } };
  return `${err.name && err.name !== "Error" ? err.name + ": " : ""}${err.message ?? String(e)}${err.cause?.code ? ` (${err.cause.code})` : ""}`.slice(0, 200);
}

export const today = () => new Date().toISOString().slice(0, 10);
export const out = (v: unknown) => console.log(JSON.stringify(v, null, 1));
