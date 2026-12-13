/**
 * Coverage map: for every company you care about, can the job finder actually read its jobs? And when it
 * can't, what's the fallback (usually the company's own job-alert emails, read by /alerts).
 *
 * Also: board status from each run (me/state/board-status.json), and the posting recheck for roles in the
 * tracker (closed, reposted, still open).
 */
import type { NormalizedJob } from "./core/index.js";
import { normalizeCompanyName } from "./core/index.js";

export interface BoardStatus { vendor: string; board: string; ok: boolean; jobs: number; error: string | null; at: string; fails: number }
export type BoardStatusFile = Record<string, BoardStatus>;

/** Readers that work from a plain server (public JSON APIs). The rest often refuse automated reads or rate-limit. */
export const RELIABLE = new Set(["greenhouse", "lever", "ashby", "smartrecruiters", "workable", "recruitee", "teamtailor", "personio", "bamboohr", "rippling", "breezy"]);
export const FRAGILE = new Set(["workday", "eightfold", "oracle", "avature", "amazon", "sitemap"]);

export function recordStatus(prev: BoardStatusFile, vendor: string, board: string, ok: boolean, jobs: number, error: string | null, at: string): BoardStatusFile {
  const k = `${vendor}:${board}`;
  const old = prev[k];
  prev[k] = { vendor, board, ok, jobs, error: error ? error.slice(0, 200) : null, at, fails: ok ? 0 : (old?.fails ?? 0) + 1 };
  return prev;
}

export interface CoverageCompany { name: string; vendor: string | null; board: string | null; domain: string | null; tier: number | null; watch: boolean }
export interface CoverageRow extends CoverageCompany { state: "read" | "fragile" | "failing" | "no board" | "unknown"; jobs: number | null; lastError: string | null; fallback: string | null }

export function coverageRows(companies: CoverageCompany[], status: BoardStatusFile): CoverageRow[] {
  return companies.map((c) => {
    const st = c.vendor && c.board ? status[`${c.vendor}:${c.board}`] : undefined;
    const site = c.domain ? `its careers site (${c.domain})` : "its careers site";
    let state: CoverageRow["state"], fallback: string | null = null;
    if (!c.vendor || !c.board) {
      state = "no board";
      fallback = `No job board on file. Sign up for job alerts on ${site} and run /alerts on them; add the board if you find one (/contribute).`;
    } else if (st && !st.ok) {
      state = "failing";
      fallback = /429|403|refus|robots/i.test(st.error ?? "")
        ? `The board refuses or rate-limits automated reads. Don't work around it: sign up for job alerts on ${site} and run /alerts.`
        : `Last read failed (${st.error ?? "error"}). Check the board id with \`scout board ${c.vendor}:${c.board}\`; meanwhile use job alerts from ${site}.`;
    } else if (FRAGILE.has(c.vendor)) {
      state = st ? "read" : "fragile";
      fallback = `${c.vendor} sites often rate-limit. Back it up with job alerts from ${site}, read by /alerts.`;
    } else {
      state = st ? "read" : "unknown";
      if (!st) fallback = "Not read yet: the next /scout or /watch run will check it.";
    }
    return { ...c, state, jobs: st?.jobs ?? null, lastError: st && !st.ok ? st.error : null, fallback };
  }).sort((a, b) => (a.tier ?? 9) - (b.tier ?? 9) || a.name.localeCompare(b.name));
}

export function coverageMarkdown(rows: CoverageRow[]): string {
  const n = (s: CoverageRow["state"]) => rows.filter((r) => r.state === s).length;
  const lines = [`Coverage: ${n("read")} read · ${n("fragile")} fragile · ${n("failing")} failing · ${n("no board")} no board · ${n("unknown")} not checked yet`, ""];
  for (const r of rows.filter((x) => x.state !== "read" || x.fallback))
    lines.push(`- ${r.name}${r.tier ? ` (tier ${r.tier})` : ""}: ${r.state}${r.vendor ? ` [${r.vendor}:${r.board}]` : ""}${r.fallback ? ` — ${r.fallback}` : ""}`);
  return lines.join("\n");
}

// ------------------------------------------------------------------ recheck

export interface TrackedRole { key: string; company: string; role: string; status: string; url: string }
export interface RecheckResult { key: string; company: string; role: string; status: string; state: "open" | "closed" | "reposted" | "unknown"; note: string; newUrl?: string | null }

function idOf(url: string): string | null {
  const m = /(?:jobs?|positions?|postings?|job_id=|gh_jid=|req)[/=]?([A-Za-z0-9-]{5,})/i.exec(url) ?? /\/([0-9a-f-]{8,}|\d{5,})(?:[/?#]|$)/i.exec(url);
  return m ? m[1]!.toLowerCase() : null;
}
const normTitle = (t: string) => t.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Compare a tracked role with the board's current listing. `complete` = the board listing was read in full. */
export function recheckRole(r: TrackedRole, jobs: NormalizedJob[], complete: boolean): RecheckResult {
  const base = { key: r.key, company: r.company, role: r.role, status: r.status };
  const id = idOf(r.url);
  const byUrl = jobs.find((j) => j.applyUrl && (j.applyUrl === r.url || (id && (idOf(j.applyUrl) === id || j.applyUrl.toLowerCase().includes(id)))));
  if (byUrl) return { ...base, state: "open", note: "still listed" };
  const same = jobs.find((j) => normTitle(j.title) === normTitle(r.role));
  if (same) return { ...base, state: "reposted", note: "the same title is listed under a new link: the old posting was closed and re-opened, or a second opening", newUrl: same.applyUrl };
  if (!complete) return { ...base, state: "unknown", note: "the board was only partly read; can't tell" };
  return { ...base, state: "closed", note: "no longer on the company's board" };
}

export function companyMatches(a: string, b: string): boolean {
  return normalizeCompanyName(a) === normalizeCompanyName(b);
}
