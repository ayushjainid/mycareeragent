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

let sponsorCache: Map<string, number> | null = null;
export function sponsorFilings(company: string, country = "US"): number | null {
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

/** A US employer's green-card (PERM) record from data/sponsors/us_perm.csv, entities summed like sponsorFilings. */
export interface PermRecord { cases: number; certified: number; medianDays: number | null }
let permCache: Map<string, PermRecord> | null = null;
export function permRecord(company: string): PermRecord | null {
  if (!permCache) {
    permCache = new Map();
    for (const r of readCsv(join(ROOT, "data", "sponsors", "us_perm.csv")))
      permCache.set(r.employer_norm!, { cases: Number(r.cases) || 0, certified: Number(r.certified) || 0, medianDays: r.median_days ? Number(r.median_days) : null });
  }
  if (!permCache.size) return null;
  const norm = normalizeCompanyName(company);
  const hit = permCache.get(norm);
  if (hit) return hit;
  let cases = 0, certified = 0, any = false;
  const flat = norm.replace(/ /g, "");
  for (const [k, v] of permCache) if (k.startsWith(`${norm} `) || (flat.length >= 5 && k.replace(/ /g, "").startsWith(flat))) { cases += v.cases; certified += v.certified; any = true; }
  return any ? { cases, certified, medianDays: null } : { cases: 0, certified: 0, medianDays: null };
}

export function reason(e: unknown): string {
  const err = e as Error & { cause?: { code?: string } };
  return `${err.name && err.name !== "Error" ? err.name + ": " : ""}${err.message ?? String(e)}${err.cause?.code ? ` (${err.cause.code})` : ""}`.slice(0, 200);
}

export const today = () => new Date().toISOString().slice(0, 10);
export const out = (v: unknown) => console.log(JSON.stringify(v, null, 1));
