// scout: the deterministic half of job search. Claude does the judgement; this does the fetching,
// filtering, matching and counting.
//
//   run       [--me me] [--days 3] [--limit 60] [--no-boards] [--no-freehire]   new candidates for /rank
//   board     <vendor:board>                    probe one job board
//   guard     <file|->                          clean a posting, report hidden/injected text
//   fetch     <url>                             one posting page as clean text (robots.txt honoured)
//   sponsor   <employer> [--country US]         sponsor filings for an employer
//   mark      <key> <status> [--score N] [--note text]   record a /rank decision
//   watch     [--first]                         new matching roles at me/watchlist.yaml companies
//   signals   [--days 45]                       hiring signals from watchlist company feeds
//   referrals import [--linkedin Connections.csv] [--messages messages.csv] [--google contacts.csv] [--csv other.csv]
//   referrals match  [--companies "A,B"] [--sender "Your Name"]   contacts at tracker/watchlist companies
//   gaps      [--days 30]                       skill-gap heatmap over recent postings
//   ats       --text cv.txt [--pages N] [--posting posting.md] [--required "a|b"]   judge an extracted CV text layer

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  checkTextLayer, eligibilityGate, extractRequirements, guardPosting, inferCountry, languageGate, normalizeCompanyName, postingSignals,
  type DeclaredLanguage, type GateResult, type NormalizedJob, type WorkAuthStatus,
} from "./core/index.js";
import { fetchAny } from "./ats/adapters.js";
import { jobPostingsIn } from "./ats/feeds.js";
import { foldNearDuplicates, repostVerdict } from "./dedupe.js";
import { searchFreehire } from "./freehire.js";
import { gapMarkdown, skillGaps, type PostingText } from "./gaps.js";
import { politeFetch } from "./lib/robots.js";
import { fromGenericCsv, fromGoogleCsv, importLinkedIn, matchTargets, mergeContacts, type Contact, type Target } from "./referrals.js";
import {
  cmd, flag, has, jobKey, loadSeen, meDir, out, positional, readCsv, readJson, readYaml, reason, ROOT, saveSeen, sponsorFilings,
  statePath, today, UA, writeJson,
} from "./shared.js";
import { runSignals, type SignalRule } from "./signals.js";
import { runWatch, type Watchlist } from "./watch.js";

export { jobKey };

interface Prefs {
  roles: string[]; seniority?: string[]; exclude_titles?: string[]; countries: string[]; cities?: string[];
  remote?: "required" | "preferred" | "any" | "onsite-ok"; pay?: { currency?: string; base_min?: number; total_target?: number };
  needs_sponsorship?: boolean; min_sponsor_filings?: number; work_status?: WorkAuthStatus;
  languages?: Array<{ language: string; level: string }>;
  companies?: { prefer?: string[]; avoid?: string[] }; sources?: { freehire?: boolean; boards?: boolean; days?: number };
}

// ------------------------------------------------------------------ scoring

interface Candidate {
  key: string; title: string; company: string; location: string | null; country: string | null; remote: string;
  url: string | null; postedAt: string | null; pay: NormalizedJob["pay"]; source: string;
  sponsorFilings: number | null; gates: { verdict: string; notes: string[] }; prescore: number; why: string[];
  description: string; repost?: string | null; alsoAt?: Array<{ title: string; location: string | null; url: string | null }>;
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
  const p = readYaml<Prefs>(join(meDir, "preferences.yaml"));
  if (!p) { console.error(`No ${join(meDir, "preferences.yaml")}: run /setup first.`); process.exit(2); }
  const days = Number(flag("days") ?? p.sources?.days ?? 3);
  const limit = Number(flag("limit") ?? 60);
  const countries = (p.countries ?? ["US"]).map((c) => c.toUpperCase());
  const status: WorkAuthStatus | null = p.work_status ?? (p.needs_sponsorship ? "needs_sponsorship" : null);
  const declared = (p.languages ?? []).map((l) => ({ language: l.language, level: (/native/i.test(l.level) ? "native" : /fluent|c2/i.test(l.level) ? "C2" : /c1|professional/i.test(l.level) ? "C1" : /b2|conversational/i.test(l.level) ? "B2" : /b1/i.test(l.level) ? "B1" : "A2") })) as DeclaredLanguage[];
  const avoid = new Set((p.companies?.avoid ?? []).map(normalizeCompanyName));
  const exclude = (p.exclude_titles ?? []).map((x) => x.toLowerCase());
  const seen = loadSeen();
  const now = new Date();
  const f = politeFetch(fetch);
  const raw: Array<{ job: NormalizedJob; company: string; source: string; country: string | null }> = [];
  const log: string[] = [];

  if (p.sources?.boards !== false && !has("no-boards")) {
    const boards = [...readCsv(join(ROOT, "data", "companies.csv")), ...readCsv(join(meDir, "companies.csv"))].filter((b) => b.ats_vendor && b.ats_board);
    let i = 0, ok = 0, failed = 0;
    const failures: string[] = [];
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
  const reposts: Array<{ key: string; company: string; title: string; url: string | null; note: string; status: string }> = [];
  const dropped = { seen: 0, country: 0, title: 0, avoid: 0, gate: 0, pay: 0, sponsor: 0, remote: 0, old: 0, duplicate: 0 };
  for (const { job: j, company, source, country: c0 } of raw) {
    const key = jobKey(company, j.title);
    if (byKey.has(key)) continue;
    const prior = seen[key];
    if (prior) {
      // Track sightings so long-running and re-listed roles can be flagged.
      const v = repostVerdict(prior, j.postedAt, now);
      if (prior.last?.slice(0, 10) !== now.toISOString().slice(0, 10)) prior.n = (prior.n ?? 1) + 1;
      prior.last = now.toISOString();
      if (j.postedAt && (!prior.posted || j.postedAt > prior.posted)) prior.posted = j.postedAt;
      if (v.repost && prior.status !== "applied" && !reposts.some((r) => r.key === key))
        reposts.push({ key, company, title: j.title, url: j.applyUrl, note: v.note!, status: prior.status });
      dropped.seen++;
      continue;
    }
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
    if (verdict === "FAIL") { dropped.gate++; seen[key] = { first: now.toISOString(), status: "gate-fail", note: notes.join(" | ").slice(0, 300), title: j.title, company, url: j.applyUrl, last: now.toISOString(), n: 1, posted: j.postedAt }; continue; }
    const filings = country === "US" || !country ? sponsorFilings(company, "US") : sponsorFilings(company, country);
    if (p.needs_sponsorship && (p.min_sponsor_filings ?? 0) > 0 && filings !== null && filings < (p.min_sponsor_filings ?? 0) && (country ?? "US") === "US") { dropped.sponsor++; continue; }
    const base = { key, title: j.title, company, location: j.locationText, country, remote: j.remoteType, url: j.applyUrl, postedAt: j.postedAt, pay: j.pay,
      source, sponsorFilings: filings, gates: { verdict, notes }, description: text.slice(0, 6000) };
    const { score, why } = prescore(base, p);
    byKey.set(key, { ...base, prescore: score, why });
  }
  // The same role posted per city or per team: keep the best one and list the rest.
  const { kept, folded } = foldNearDuplicates([...byKey.values()]);
  dropped.duplicate = folded;
  const list = kept.sort((a, b) => b.prescore - a.prescore).slice(0, limit);
  for (const c of list) if (c.alsoAt?.length) c.why.push(`also posted ${c.alsoAt.length}× more (folded)`);
  const path = flag("out") ?? statePath(`candidates-${today()}.json`);
  writeJson(path, { generated: now.toISOString(), days, log, dropped, total: kept.length, reposts, candidates: list });
  // Candidates offered to /rank count as seen, so tomorrow brings only new ones.
  for (const c of [...list, ...list.flatMap((x) => (x.alsoAt ?? []).map((a) => ({ ...x, key: jobKey(x.company, a.title), title: a.title, url: a.url })))])
    seen[c.key] ??= { first: now.toISOString(), status: "candidate", title: c.title, company: c.company, url: c.url, last: now.toISOString(), n: 1, posted: c.postedAt };
  saveSeen(seen);
  out({ wrote: path, fetched: raw.length, kept: kept.length, offered: list.length, reposts: reposts.length, dropped, log });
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
    const contacts = readJson<Contact[]>(store, []);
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

// ------------------------------------------------------------------ main

async function main() {
  if (cmd === "run") return run();
  if (cmd === "board") {
    const [vendor, ...b] = (positional[0] ?? "").split(":");
    const r = await fetchAny({ vendor: vendor as never, board: b.join(":") }, { fetcher: politeFetch(fetch), maxPages: 2, maxDetails: 3 });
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
    const r = await politeFetch(fetch)(url, { headers: { "user-agent": UA, accept: "text/html,application/json" } });
    const body = await r.text();
    const jp = jobPostingsIn(body)[0];
    const { text, report } = guardPosting(jp && typeof jp.description === "string" ? `<h1>${jp.title ?? ""}</h1>${jp.description}` : body);
    return out({ status: r.status, structured: !!jp, title: jp?.title ?? null, report, text: text.slice(0, 20000) });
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
  console.error("commands: run | board | guard | fetch | sponsor | mark | watch | signals | referrals | gaps | ats   (see the header of tools/scout/src/cli.ts)");
  process.exit(2);
}

main().catch((e) => {
  console.error(`scout: ${reason(e)}`);
  if (process.env.SCOUT_DEBUG) console.error(e);
  process.exit(1);
});
