// scout: the deterministic half of job search. Claude does the judgement; this does the fetching,
// filtering, matching and counting.
//
//   run       [--me me] [--days 3] [--limit 60] [--no-boards] [--no-freehire]   new candidates for /rank
//   board     <vendor:board>                    probe one job board
//   guard     <file|->                          clean a posting, report hidden/injected text
//   fetch     <url>                             one posting page as clean text (robots.txt honoured)
//   sponsor   <employer> [--country US] [--kind forward-deployed]   sponsor filings (found or not, via which alias) and PERM record
//   mark      <key> <status> [--score N] [--note text]   record a /rank decision
//   watch     [--first]                         new matching roles at me/watchlist.yaml companies
//   signals   [--days 45]                       hiring signals from watchlist company feeds
//   referrals import [--linkedin Connections.csv] [--messages messages.csv] [--google contacts.csv] [--csv other.csv]
//   referrals match  [--companies "A,B"] [--sender "Your Name"]   contacts at tracker/watchlist companies
//   gaps      [--days 30]                       skill-gap heatmap over recent postings
//   alerts    <file|dir>… [--no-resolve]      jobs from saved job-alert emails, matched to employer postings
//   coverage  [--probe] [--all] [--json]        which target companies' jobs can be read, and the fallback when not
//   recheck                                     tracked roles still open, closed, or reposted on the company's board
//   tags      <file|-> [--title T]              travel, office days, data-plumbing share, quota, customer-facing
//   ats       --text cv.txt [--pages N] [--posting posting.md] [--required "a|b"]   judge an extracted CV text layer

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  checkTextLayer, eligibilityGate, extractRequirements, guardPosting, inferCountry, languageGate, normalizeCompanyName, postingSignals, roleKind, roleTags,
  type DeclaredLanguage, type GateResult, type RoleTags, type NormalizedJob, type WorkAuthStatus,
} from "./core/index.js";
import { fetchAny } from "./ats/adapters.js";
import { jobPostingsIn } from "./ats/feeds.js";
import { parseAlertEmail, type AlertJob } from "./alerts.js";
import { foldNearDuplicates, repostVerdict } from "./dedupe.js";
import { companyMatches, coverageMarkdown, coverageRows, recheckRole, recordStatus, type BoardStatusFile, type CoverageCompany, type RecheckResult, type TrackedRole } from "./coverage.js";
import { searchFreehire } from "./freehire.js";
import { gapMarkdown, skillGaps, type PostingText } from "./gaps.js";
import { politeFetch } from "./lib/robots.js";
import { applyEmailHistory, fromGenericCsv, fromGoogleCsv, importLinkedIn, matchTargets, mergeContacts, type Contact, type Target } from "./referrals.js";
import {
  baseFetch, cmd, flag, has, jobKey, loadSeen, meDir, out, permRecord, positional, readCsv, readJson, readYaml, reason, ROOT, saveSeen, sponsorFilings, sponsorLookup,
  statePath, today, UA, writeJson,
} from "./shared.js";
import { runSignals, type SignalRule } from "./signals.js";
import { runWatch, type Watchlist } from "./watch.js";
import type { PermRecord, Seen } from "./shared.js";

export { jobKey };

interface Prefs {
  roles: string[]; seniority?: string[]; exclude_titles?: string[]; countries: string[]; cities?: string[];
  remote?: "required" | "preferred" | "any" | "onsite-ok"; pay?: { currency?: string; base_min?: number; total_target?: number };
  needs_sponsorship?: boolean; min_sponsor_filings?: number; work_status?: WorkAuthStatus;
  languages?: Array<{ language: string; level: string }>;
  companies?: { prefer?: string[]; avoid?: string[] }; sources?: { freehire?: boolean; boards?: boolean; days?: number };
  /** How much a US employer's green-card (PERM) record should count: important | normal | off. */
  green_card?: "important" | "normal" | "off";
  /** Role-shape limits: most travel (%), most office days a week, and work to avoid. Over a limit = a penalty and a note, not a drop. */
  travel_max_pct?: number; max_travel?: number; max_office_days?: number; avoid_quota?: boolean; avoid_data_plumbing?: boolean;
  /** Drop companies with no sponsor record under any known name (default: keep them, flagged "no record found"). */
  drop_unknown_sponsors?: boolean;
}

/** The parts of me/immigration.yaml that change how much an employer's PERM record matters. */
interface Immigration { green_card?: { i140_approved?: string | null; priority_date?: string | null }; niw?: { status?: string | null; approved_on?: string | null } }

// ------------------------------------------------------------------ scoring

interface Candidate {
  key: string; title: string; company: string; location: string | null; country: string | null; remote: string;
  url: string | null; postedAt: string | null; pay: NormalizedJob["pay"]; source: string;
  sponsorFilings: number | null; sponsorMatched: boolean | null; sponsorVia?: string | null; perm: PermRecord | null; kind: string; tags: RoleTags;
  gates: { verdict: string; notes: string[] }; prescore: number; why: string[];
  description: string; integrity?: string | null; repost?: string | null; alsoAt?: Array<{ title: string; location: string | null; url: string | null }>;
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
  if (c.sponsorFilings) { s += Math.min(12, Math.log10(1 + c.sponsorFilings) * 4); why.push(`${c.sponsorFilings} sponsor filings (${c.country ?? "?"})${c.sponsorVia?.includes("entities") ? `; ${c.sponsorVia}` : ""}`); }
  else if (c.sponsorMatched === false && p.needs_sponsorship) why.push("no sponsor record found under this name: check the legal name or ask");
  const gc = gcWeight;
  if (gc > 0 && (c.country ?? "US") === "US" && c.perm !== null) {
    const { certified, cases } = c.perm;
    const fam = c.perm.family;
    if (certified >= 10 && cases > 0 && certified / cases >= 0.85) { s += 6 * gc; why.push(`green-card sponsor (${certified} PERM certified)`); }
    else if (certified > 0) { s += 2 * gc; why.push(`some PERM history (${certified} certified)`); }
    else if (c.sponsorFilings) { s -= 4 * gc; why.push("no PERM cases on record: ask about green card timing"); }
    if (fam && fam.name !== "other") {
      if (fam.certified >= 3) { s += 2 * gc; why.push(`${fam.certified} PERM certified for ${fam.name} roles`); }
      else if (certified >= 10 && fam.cases === 0) why.push(`PERM history, but none for ${fam.name} roles`);
    }
  }
  const tg = c.tags;
  const maxTravel = p.travel_max_pct ?? p.max_travel;
  if (tg.travelPct !== null && maxTravel !== undefined && tg.travelPct > maxTravel) { s -= 10; why.push(`travel ${tg.travelPct}% (over your ${maxTravel}%)`); }
  if (tg.officeDays !== null && p.max_office_days !== undefined && tg.officeDays > p.max_office_days) { s -= 6; why.push(`${tg.officeDays} office days a week (over your ${p.max_office_days})`); }
  if (tg.quota && p.avoid_quota) { s -= 10; why.push("mentions quota or commission"); }
  if (tg.dataPlumbing !== null && tg.dataPlumbing >= 0.6 && p.avoid_data_plumbing) { s -= 6; why.push(`mostly data plumbing (${Math.round(tg.dataPlumbing * 100)}% of the work words)`); }
  if (p.companies?.prefer?.some((x) => normalizeCompanyName(x) === normalizeCompanyName(c.company))) { s += 15; why.push("preferred company"); }
  if (c.gates.verdict === "FLAG") { s -= 8; why.push("gate flag: check"); }
  return { score: Math.round(s), why };
}


// ------------------------------------------------------------------ one job: filters, gates, score

type DropReason = "seen" | "country" | "title" | "avoid" | "gate" | "pay" | "sponsor" | "remote" | "old" | "duplicate";
type Repost = { key: string; company: string; title: string; url: string | null; note: string; status: string };
const emptyDropped = (): Record<DropReason, number> => ({ seen: 0, country: 0, title: 0, avoid: 0, gate: 0, pay: 0, sponsor: 0, remote: 0, old: 0, duplicate: 0 });

/** Green-card weight for prescore: 0 off, 1 normal, 2 important; halved when an I-140 is already approved (the priority date is kept). */
let gcWeight = 0;
let gcNote: string | null = null;

interface Ctx { p: Prefs; days: number; countries: string[]; status: WorkAuthStatus | null; declared: DeclaredLanguage[]; avoid: Set<string>; exclude: string[] }

function context(p: Prefs, days: number): Ctx {
  const gc = p.green_card ?? (p.needs_sponsorship ? "normal" : "off");
  gcWeight = gc === "important" ? 2 : gc === "normal" ? 1 : 0;
  const im = readYaml<Immigration>(join(meDir, "immigration.yaml"));
  const approved = im?.green_card?.i140_approved || im?.niw?.approved_on || (im?.niw?.status === "approved" ? "yes" : null);
  gcNote = null;
  if (approved && gcWeight) { gcWeight /= 2; gcNote = "an I-140 is approved, so the priority date carries over: PERM records count half"; }
  return {
    p, days, countries: (p.countries ?? ["US"]).map((c) => c.toUpperCase().replace(/^UK$/, "GB")),
    status: p.work_status ?? (p.needs_sponsorship ? "needs_sponsorship" : null),
    declared: (p.languages ?? []).map((l) => ({ language: l.language, level: (/native/i.test(l.level) ? "native" : /fluent|c2/i.test(l.level) ? "C2" : /c1|professional/i.test(l.level) ? "C1" : /b2|conversational/i.test(l.level) ? "B2" : /b1/i.test(l.level) ? "B1" : "A2") })) as DeclaredLanguage[],
    avoid: new Set((p.companies?.avoid ?? []).map(normalizeCompanyName)),
    exclude: (p.exclude_titles ?? []).map((x) => x.toLowerCase()),
  };
}

/** Filters, gates and prescore for one job: a candidate, or the reason it was dropped. Updates seen.json entries. */
function consider(ctx: Ctx, seen: Seen, j: NormalizedJob, company: string, source: string, c0: string | null, now: Date, reposts: Repost[]):
  { candidate: Candidate } | { drop: DropReason } {
  const { p, days, countries, status, declared, avoid, exclude } = ctx;
  const key = jobKey(company, j.title);
  const prior = seen[key];
  if (prior) {
    // Track sightings so long-running and re-listed roles can be flagged.
    const v = repostVerdict(prior, j.postedAt, now);
    if (prior.last?.slice(0, 10) !== now.toISOString().slice(0, 10)) prior.n = (prior.n ?? 1) + 1;
    prior.last = now.toISOString();
    if (j.postedAt && (!prior.posted || j.postedAt > prior.posted)) prior.posted = j.postedAt;
    if (v.repost && prior.status !== "applied" && !reposts.some((r) => r.key === key))
      reposts.push({ key, company, title: j.title, url: j.applyUrl, note: v.note!, status: prior.status });
    return { drop: "seen" };
  }
  const country = c0 ?? inferCountry(j.locationText);
  if (country && !countries.includes(country)) return { drop: "country" };
  if (p.cities?.length && j.remoteType !== "remote" && !p.cities.some((c) => (j.locationText ?? "").toLowerCase().includes(c.toLowerCase()))) return { drop: "country" };
  const t = j.title.toLowerCase();
  if (exclude.some((x) => t.includes(x))) return { drop: "title" };
  if (!p.roles.some((r) => [...words(r)].some((w) => w.length > 2 && words(t).has(w)))) return { drop: "title" };
  if (avoid.has(normalizeCompanyName(company))) return { drop: "avoid" };
  if (p.remote === "required" && j.remoteType !== "remote") return { drop: "remote" };
  if (j.postedAt && (now.getTime() - Date.parse(j.postedAt)) / 864e5 > Math.max(days, 1) + 30) return { drop: "old" };
  if (j.pay?.max && p.pay?.base_min && (j.pay.currency ?? p.pay.currency) === (p.pay.currency ?? "USD") && j.pay.max < p.pay.base_min * 0.9) return { drop: "pay" };
  // Postings are data, not instructions: strip hidden text and note anything aimed at an AI reader.
  const guarded = j.descriptionText ? guardPosting(j.descriptionText) : null;
  const text = guarded?.text ?? j.descriptionText ?? "";
  const gates: GateResult[] = [eligibilityGate(postingSignals(text), status)];
  if (declared.length) gates.push(languageGate(text, declared));
  const verdict = gates.some((g) => g.verdict === "FAIL") ? "FAIL" : gates.some((g) => g.verdict === "FLAG") ? "FLAG" : "PASS";
  const notes = gates.flatMap((g) => g.notes);
  if (verdict === "FAIL") {
    seen[key] = { first: now.toISOString(), status: "gate-fail", note: notes.join(" | ").slice(0, 300), title: j.title, company, url: j.applyUrl, last: now.toISOString(), n: 1, posted: j.postedAt };
    return { drop: "gate" };
  }
  const sp = sponsorLookup(company, country && country !== "US" ? country : "US");
  const filings = sp ? sp.filings : null;
  if (p.needs_sponsorship && (country ?? "US") === "US" && sp) {
    // A company we can't find under any name is unknown, not a non-sponsor: keep it (flagged) unless asked otherwise.
    if (sp.matched && (p.min_sponsor_filings ?? 0) > 0 && sp.filings < (p.min_sponsor_filings ?? 0)) return { drop: "sponsor" };
    if (!sp.matched && p.drop_unknown_sponsors) return { drop: "sponsor" };
  }
  const kind = roleKind(j.title);
  const perm = (country ?? "US") === "US" ? permRecord(company, kind) : null;
  const base = { key, title: j.title, company, location: j.locationText, country, remote: j.remoteType, url: j.applyUrl, postedAt: j.postedAt, pay: j.pay,
    source, sponsorFilings: filings, sponsorMatched: sp ? sp.matched : null, sponsorVia: sp?.via ?? null, perm, kind, tags: roleTags(text), gates: { verdict, notes }, description: text.slice(0, 6000),
    integrity: guarded && guarded.report.level === "alarm" ? guarded.report.verdict : null };
  const { score, why } = prescore(base, p);
  if (base.integrity) why.unshift(`posting has hidden text aimed at AI (${base.integrity}): read it yourself before applying`);
  return { candidate: { ...base, prescore: base.integrity ? score - 15 : score, why } };
}

// ------------------------------------------------------------------ run

async function run() {
  const p = readYaml<Prefs>(join(meDir, "preferences.yaml"));
  if (!p) { console.error(`No ${join(meDir, "preferences.yaml")}: run /setup first.`); process.exit(2); }
  const days = Number(flag("days") ?? p.sources?.days ?? 3);
  const limit = Number(flag("limit") ?? 60);
  const countries = (p.countries ?? ["US"]).map((c) => c.toUpperCase());
  const seen = loadSeen();
  const now = new Date();
  const f = politeFetch(baseFetch);
  const raw: Array<{ job: NormalizedJob; company: string; source: string; country: string | null }> = [];
  const log: string[] = [];

  if (p.sources?.boards !== false && !has("no-boards")) {
    const boards = [...readCsv(join(ROOT, "data", "companies.csv")), ...readCsv(join(meDir, "companies.csv"))].filter((b) => b.ats_vendor && b.ats_board);
    let i = 0, ok = 0, failed = 0;
    const failures: string[] = [];
    const status = readJson<BoardStatusFile>(statePath("board-status.json"), {});
    const at = now.toISOString();
    const worker = async () => {
      while (i < boards.length) {
        const b = boards[i++]!;
        try {
          const r = await fetchAny({ vendor: b.ats_vendor as never, board: b.ats_board! }, { fetcher: f, maxDetails: 40 });
          for (const j of r.jobs) raw.push({ job: j, company: b.name!, source: b.ats_vendor!, country: inferCountry(j.locationText) });
          recordStatus(status, b.ats_vendor!, b.ats_board!, true, r.jobs.length, null, at);
          ok++;
        } catch (e) { failed++; failures.push(`${b.name} (${b.ats_vendor}): ${reason(e)}`); recordStatus(status, b.ats_vendor!, b.ats_board!, false, 0, reason(e), at); }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    writeJson(statePath("board-status.json"), status);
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
  const reposts: Repost[] = [];
  const dropped = emptyDropped();
  const ctx = context(p, days);
  for (const { job: j, company, source, country: c0 } of raw) {
    const key = jobKey(company, j.title);
    if (byKey.has(key)) continue;
    const r = consider(ctx, seen, j, company, source, c0, now, reposts);
    if ("drop" in r) { dropped[r.drop]++; continue; }
    byKey.set(key, r.candidate);
  }
  // The same role posted per city or per team: keep the best one and list the rest.
  const { kept, folded } = foldNearDuplicates([...byKey.values()]);
  dropped.duplicate = folded;
  const list = kept.sort((a, b) => b.prescore - a.prescore).slice(0, limit);
  for (const c of list) if (c.alsoAt?.length) c.why.push(`also posted ${c.alsoAt.length}× more (folded)`);
  const path = flag("out") ?? statePath(`candidates-${today()}.json`);
  const carried = carryOver(path, list, seen);
  writeJson(path, { generated: now.toISOString(), days, log, dropped, total: kept.length, reposts, carried: carried.length, candidates: [...list, ...carried] });
  // Candidates offered to /rank count as seen, so tomorrow brings only new ones.
  for (const c of [...list, ...list.flatMap((x) => (x.alsoAt ?? []).map((a) => ({ ...x, key: jobKey(x.company, a.title), title: a.title, url: a.url })))])
    seen[c.key] ??= { first: now.toISOString(), status: "candidate", title: c.title, company: c.company, url: c.url, last: now.toISOString(), n: 1, posted: c.postedAt };
  saveSeen(seen);
  out({ wrote: path, fetched: raw.length, kept: kept.length, offered: list.length, reposts: reposts.length, dropped, log });
}

/** A second run on the same day must not wipe candidates the first run offered and /rank hasn't scored yet. */
function carryOver<T extends { key: string }>(path: string, fresh: T[], seen: Record<string, { status?: string }>): T[] {
  if (!existsSync(path)) return [];
  const prev = readJson<{ candidates?: T[] }>(path, {}).candidates ?? [];
  const have = new Set(fresh.map((c) => c.key));
  return prev.filter((c) => !have.has(c.key) && (seen[c.key]?.status ?? "candidate") === "candidate");
}

// ------------------------------------------------------------------ referrals, gaps, ats

function trackerTargets(): Target[] {
  const rows = readCsv(statePath("applications.csv"));
  const open = rows.filter((r) => !["Rejected", "Withdrawn", "Accepted", "No response"].includes(r.Status ?? ""));
  const t: Target[] = open.map((r) => ({ company: r.Company ?? "", role: r.Role, url: r["Posting URL"] || null }));
  const w = readYaml<Watchlist>(join(meDir, "watchlist.yaml"));
  for (const c of w?.companies ?? []) if (!t.some((x) => normalizeCompanyName(x.company) === normalizeCompanyName(c.name))) t.push({ company: c.name });
  return t.filter((x) => x.company);
}

async function referrals() {
  const sub = positional[0];
  const store = join(meDir, "network", "contacts.json");
  if (sub === "import") {
    const lists: Contact[][] = [readJson<Contact[]>(store, [])];
    const warnings: string[] = [];
    const li = flag("linkedin");
    if (li) {
      const r = importLinkedIn(readFileSync(li, "utf8"), flag("messages") ? readFileSync(flag("messages")!, "utf8") : null);
      lists.push(r.contacts); warnings.push(...r.warnings);
    }
    if (flag("google")) lists.push(fromGoogleCsv(readFileSync(flag("google")!, "utf8")));
    if (flag("csv")) lists.push(fromGenericCsv(readFileSync(flag("csv")!, "utf8")));
    const merged = mergeContacts(...lists);
    writeJson(store, merged);
    const companies = new Set(merged.map((c) => c.companyNorm).filter(Boolean));
    return out({ wrote: store, contacts: merged.length, companies: companies.size, warnings });
  }
  if (sub === "match") {
    const history = readCsv(join(meDir, "network", "email_history.csv")).map((r) => ({ email: r.email ?? "", name: r.name, sent: Number(r.sent) || 0, received: Number(r.received) || 0, last: r.last || null }));
    const contacts = applyEmailHistory(readJson<Contact[]>(store, []), history);
    if (!contacts.length) { console.error(`No contacts yet: scout referrals import --linkedin Connections.csv (see /referrals).`); process.exit(2); }
    const targets: Target[] = flag("companies") ? flag("companies")!.split(",").map((c) => ({ company: c.trim() })) : trackerTargets();
    const cv = readYaml<{ basics?: { name?: string } }>(join(meDir, "cv.yaml"));
    const matches = matchTargets(contacts, targets, flag("sender") ?? cv?.basics?.name ?? "");
    writeJson(statePath(`referrals-${today()}.json`), matches);
    return out({ targets: targets.length, withContacts: matches.length, matches: matches.map((m) => ({ ...m, contacts: m.contacts.map(({ ask, ...c }) => ({ name: c.name, title: c.title, warmth: c.warmth, source: c.source, email: c.email, profileUrl: c.profileUrl, ask })) })) });
  }
  console.error("usage: referrals import [--linkedin F] [--messages F] [--google F] [--csv F] | referrals match [--companies A,B] [--sender NAME]");
  process.exit(2);
}

function postingsForGaps(days: number): PostingText[] {
  const stateDir = join(meDir, "state");
  const cutoff = Date.now() - days * 864e5;
  const seen = loadSeen();
  const posts = new Map<string, PostingText>();
  if (existsSync(stateDir)) for (const f of readdirSync(stateDir).filter((x) => /^candidates-\d{4}-\d{2}-\d{2}\.json$/.test(x))) {
    if (Date.parse(f.slice(11, 21)) < cutoff) continue;
    const d = readJson<{ candidates: Array<{ key: string; title: string; description: string }> }>(join(stateDir, f), { candidates: [] });
    for (const c of d.candidates) posts.set(c.key, { title: c.title, text: c.description, fit: seen[c.key]?.score ?? null });
  }
  const appDir = join(meDir, "applications");
  if (existsSync(appDir)) for (const k of readdirSync(appDir)) {
    const pth = join(appDir, k, "posting.md");
    if (existsSync(pth)) posts.set(k, { title: readFileSync(pth, "utf8").split("\n").find((l) => l.startsWith("# "))?.slice(2) ?? k, text: readFileSync(pth, "utf8"), fit: seen[k]?.score ?? null });
  }
  return [...posts.values()];
}


// ------------------------------------------------------------------ job-alert emails

async function alerts() {
  const p = readYaml<Prefs>(join(meDir, "preferences.yaml"));
  if (!p) { console.error("No me/preferences.yaml: run /setup first."); process.exit(2); }
  const files = positional.flatMap((x) => (existsSync(x) && statSync(x).isDirectory() ? readdirSync(x).filter((f) => /\.(html?|txt|eml)$/i.test(f)).map((f) => join(x, f)) : [x]));
  if (!files.length) { console.error("usage: alerts <email files or a folder of them> (save alert emails from Gmail first; see /alerts)"); process.exit(2); }
  const parsed: AlertJob[] = [];
  for (const f of files) parsed.push(...parseAlertEmail(readFileSync(f, "utf8")));
  const unique = [...new Map(parsed.map((a) => [jobKey(a.company ?? "?", a.title), a])).values()].filter((a) => a.company);
  const seen = loadSeen();
  const now = new Date();
  const ctx = context(p, 30);
  const f = politeFetch(baseFetch);
  const cache = new Map<string, NormalizedJob[]>();
  const candidates: Array<Candidate & { alert: AlertJob; matched: boolean }> = [];
  const dropped = emptyDropped();
  const reposts: Repost[] = [];
  const country = (ctx.countries[0] ?? "US").toLowerCase();
  for (const a of unique) {
    let job: NormalizedJob | null = null;
    if (!has("no-resolve")) {
      // The employer's own posting, through freehire's index (never the alert site itself).
      const q = a.title.replace(/\(.*?\)/g, "").trim();
      if (!cache.has(q)) {
        const r = await searchFreehire({ q, country, days: 30, fetcher: f, maxPages: 1 });
        cache.set(q, r.jobs.map((x) => ({ ...x.job, company: x.company }) as unknown as NormalizedJob));
      }
      const norm = normalizeCompanyName(a.company!);
      job = (cache.get(q) ?? []).find((x) => normalizeCompanyName((x as unknown as { company: string }).company) === norm) ?? null;
    }
    const j: NormalizedJob = job ?? ({ title: a.title, locationText: a.location, remoteType: /remote/i.test(a.location ?? "") ? "remote" : "unknown",
      applyUrl: a.fetchable ? a.link : null, postedAt: null, descriptionText: "", pay: null } as unknown as NormalizedJob);
    const r = consider(ctx, seen, j, a.company!, `alert:${a.source}`, null, now, reposts);
    if ("drop" in r) { dropped[r.drop]++; continue; }
    if (!job) r.candidate.why.push("employer posting not found yet: find it on the company's careers site before /apply");
    candidates.push({ ...r.candidate, alert: a, matched: !!job });
  }
  candidates.sort((x, y) => y.prescore - x.prescore);
  const path = statePath(`alert-candidates-${today()}.json`);
  const carried = carryOver(path, candidates, seen);
  writeJson(path, { generated: now.toISOString(), files: files.length, parsed: parsed.length, unique: unique.length, dropped, reposts, carried: carried.length, candidates: [...candidates, ...carried] });
  for (const c of candidates) seen[c.key] ??= { first: now.toISOString(), status: "candidate", title: c.title, company: c.company, url: c.url, last: now.toISOString(), n: 1, posted: c.postedAt };
  saveSeen(seen);
  out({ wrote: path, emails: files.length, jobs: parsed.length, unique: unique.length, kept: candidates.length, matchedToEmployer: candidates.filter((c) => c.matched).length, dropped });
}

// ------------------------------------------------------------------ coverage, recheck

function coverageCompanies(): CoverageCompany[] {
  const byName = new Map<string, CoverageCompany>();
  for (const b of [...readCsv(join(ROOT, "data", "companies.csv")), ...readCsv(join(meDir, "companies.csv"))])
    byName.set(normalizeCompanyName(b.name!), { name: b.name!, vendor: b.ats_vendor || null, board: b.ats_board || null, domain: b.domain || null, tier: null, watch: false });
  const wl = readYaml<Watchlist>(join(meDir, "watchlist.yaml"));
  for (const c of wl?.companies ?? []) {
    const [vendor, ...rest] = (c.board ?? "").split(":");
    const k = normalizeCompanyName(c.name);
    const prev = byName.get(k);
    byName.set(k, { name: c.name, vendor: vendor || prev?.vendor || null, board: rest.join(":") || prev?.board || null, domain: prev?.domain ?? null, tier: c.tier ?? null, watch: true });
  }
  // Only the companies you watch, plus any with a known problem, unless --all.
  return [...byName.values()];
}

async function coverage() {
  const status = readJson<BoardStatusFile>(statePath("board-status.json"), {});
  let companies = coverageCompanies();
  if (has("probe")) {
    const f = politeFetch(baseFetch);
    const at = new Date().toISOString();
    for (const c of companies.filter((x) => x.vendor && x.board && (x.watch || has("all")))) {
      try { const r = await fetchAny({ vendor: c.vendor as never, board: c.board! }, { fetcher: f, maxPages: 1, maxDetails: 0 }); recordStatus(status, c.vendor!, c.board!, true, r.jobs.length, null, at); }
      catch (e) { recordStatus(status, c.vendor!, c.board!, false, 0, reason(e), at); }
    }
    writeJson(statePath("board-status.json"), status);
  }
  if (!has("all")) companies = companies.filter((c) => c.watch || (c.vendor && c.board && status[`${c.vendor}:${c.board}`]?.ok === false));
  const rows = coverageRows(companies, status);
  writeJson(statePath("coverage.json"), { generated: new Date().toISOString(), rows });
  if (has("json")) return out(rows);
  console.log(coverageMarkdown(rows));
}

async function recheck() {
  const csv = join(meDir, "state", "applications.csv");
  const active = new Set(["Shortlisted", "Drafting", "Ready to apply", "Applied", "Recruiter screen", "Interviewing"]);
  const rows: TrackedRole[] = readCsv(csv).filter((r) => active.has(r.Status ?? "") && r["Posting URL"]).map((r) => ({ key: r.Key!, company: r.Company!, role: r.Role!, status: r.Status!, url: r["Posting URL"]! }));
  const companies = coverageCompanies();
  const f = politeFetch(baseFetch);
  const results: RecheckResult[] = [];
  const cache = new Map<string, { jobs: NormalizedJob[]; complete: boolean } | null>();
  for (const r of rows) {
    const c = companies.find((x) => companyMatches(x.name, r.company) && x.vendor && x.board);
    if (!c) { results.push({ key: r.key, company: r.company, role: r.role, status: r.status, state: "unknown", note: "no readable board for this company" }); continue; }
    const k = `${c.vendor}:${c.board}`;
    if (!cache.has(k)) {
      try { const x = await fetchAny({ vendor: c.vendor as never, board: c.board! }, { fetcher: f, maxDetails: 0 }); cache.set(k, { jobs: x.jobs, complete: x.complete !== false }); }
      catch { cache.set(k, null); }
    }
    const got = cache.get(k);
    results.push(got ? recheckRole(r, got.jobs, got.complete) : { key: r.key, company: r.company, role: r.role, status: r.status, state: "unknown", note: "couldn't read the board this time" });
  }
  const path = statePath(`recheck-${today()}.json`);
  writeJson(path, { generated: new Date().toISOString(), checked: results.length, results });
  out({ wrote: path, checked: results.length, closed: results.filter((x) => x.state === "closed").length, reposted: results.filter((x) => x.state === "reposted").length,
    changes: results.filter((x) => x.state === "closed" || x.state === "reposted") });
}

// ------------------------------------------------------------------ main

async function main() {
  if (cmd === "run") return run();
  if (cmd === "coverage") return coverage();
  if (cmd === "tags") {
    const src = positional[0] && positional[0] !== "-" ? readFileSync(positional[0], "utf8") : readFileSync(0, "utf8");
    return out({ kind: flag("title") ? roleKind(flag("title")!) : null, ...roleTags(guardPosting(src).text) });
  }
  if (cmd === "recheck") return recheck();
  if (cmd === "board") {
    const [vendor, ...b] = (positional[0] ?? "").split(":");
    const r = await fetchAny({ vendor: vendor as never, board: b.join(":") }, { fetcher: politeFetch(baseFetch), maxPages: 2, maxDetails: 3 });
    return out({ jobs: r.jobs.length, complete: r.complete, listed: r.listed, sample: r.jobs.slice(0, 3).map((j) => ({ title: j.title, location: j.locationText, url: j.applyUrl })) });
  }
  if (cmd === "guard") {
    const src = positional[0] && positional[0] !== "-" ? readFileSync(positional[0], "utf8") : readFileSync(0, "utf8");
    const { text, report } = guardPosting(src);
    return out({ report, text });
  }
  if (cmd === "fetch") {
    const url = positional[0]!;
    if (/(^|\.)linkedin\.com$/i.test(new URL(url).hostname)) { console.error("scout: linkedin.com is never fetched; find the employer's own posting."); process.exit(2); }
    const r = await politeFetch(baseFetch)(url, { headers: { "user-agent": UA, accept: "text/html,application/json" } });
    const body = await r.text();
    const jp = jobPostingsIn(body)[0];
    const { text, report } = guardPosting(jp && typeof jp.description === "string" ? `<h1>${jp.title ?? ""}</h1>${jp.description}` : body);
    return out({ status: r.status, structured: !!jp, title: jp?.title ?? null, report, text: text.slice(0, 20000) });
  }
  if (cmd === "sponsor") {
    const name = positional.join(" ");
    const country = (flag("country") ?? "US").toUpperCase();
    const sp = sponsorLookup(name, country);
    return console.log(JSON.stringify({ employer: name, norm: normalizeCompanyName(name), filings: sp?.filings ?? null, found: sp?.matched ?? null, via: sp?.via ?? null,
      perm: country === "US" ? permRecord(name, flag("kind") ?? null) : null }));
  }
  if (cmd === "mark") {
    const [key, status] = positional;
    const s = loadSeen();
    if (!key || !status) { console.error("usage: mark <key> <status> [--score N] [--note text]"); process.exit(2); }
    s[key] = { ...(s[key] ?? { first: new Date().toISOString(), title: "", company: "", url: null }), status, score: flag("score") ? Number(flag("score")) : s[key]?.score, note: flag("note") ?? s[key]?.note };
    saveSeen(s);
    return console.log(JSON.stringify({ key, ...s[key] }));
  }
  if (cmd === "watch") {
    const w = readYaml<Watchlist>(join(meDir, "watchlist.yaml"));
    if (!w?.companies?.length) { console.error(`No companies in ${join(meDir, "watchlist.yaml")} (copy me.example/watchlist.yaml).`); process.exit(2); }
    return out(await runWatch(w, { first: has("first") }));
  }
  if (cmd === "signals") {
    const w = readYaml<Watchlist>(join(meDir, "watchlist.yaml"));
    const rules = readYaml<{ rules: SignalRule[] }>(join(meDir, "signals.yaml")) ?? readYaml<{ rules: SignalRule[] }>(join(ROOT, "data", "signals.yaml"));
    if (!w?.companies?.some((c) => c.feeds?.length)) { console.error("No feeds in me/watchlist.yaml (add feeds: [url] to companies)."); process.exit(2); }
    return out(await runSignals(w.companies, rules?.rules ?? [], Number(flag("days") ?? 45)));
  }
  if (cmd === "referrals") return referrals();
  if (cmd === "alerts") return alerts();
  if (cmd === "gaps") {
    const posts = postingsForGaps(Number(flag("days") ?? 30));
    if (!posts.length) { console.error("No postings yet: run /scout first."); process.exit(2); }
    const cvPath = join(meDir, "cv.yaml");
    const r = skillGaps(posts, existsSync(cvPath) ? readFileSync(cvPath, "utf8") : "");
    writeJson(statePath(`gaps-${today()}.json`), r);
    return console.log(gapMarkdown(r, Number(flag("limit") ?? 25)));
  }
  if (cmd === "ats") {
    const textPath = flag("text");
    if (!textPath) { console.error("usage: ats --text cv.txt [--pages N] [--posting posting.md] [--required 'a|b'] [--min-pages 1 --max-pages 2]"); process.exit(2); }
    const posting = flag("posting") ? readFileSync(flag("posting")!, "utf8") : null;
    const req = posting ? extractRequirements(posting.split("\n").find((l) => l.trim())?.replace(/^#\s*/, "") ?? "", posting) : null;
    const keywords = req ? [...req.mustHave, ...req.niceToHave] : [];
    return out(checkTextLayer({
      text: readFileSync(textPath, "utf8"), pages: flag("pages") ? Number(flag("pages")) : null,
      expectedPages: { min: flag("min-pages") ? Number(flag("min-pages")) : undefined, max: flag("max-pages") ? Number(flag("max-pages")) : undefined },
      required: (flag("required") ?? "").split("|").map((s) => s.trim()).filter(Boolean), keywords,
    }));
  }
  console.error("commands: run | board | guard | fetch | sponsor | mark | watch | signals | alerts | referrals | gaps | ats | coverage | recheck | tags   (see the header of tools/scout/src/cli.ts)");
  process.exit(2);
}

main().catch((e) => {
  console.error(`scout: ${reason(e)}`);
  if (process.env.SCOUT_DEBUG) console.error(e);
  process.exit(1);
});
