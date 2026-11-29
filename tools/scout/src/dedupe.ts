// Duplicate and repost detection.
//
// Near-duplicates: one company posting the same role several times (per city, per team, through two
// sources) with slightly different titles. They are folded into one candidate that lists the others.
// Reposts: a role the user has already seen comes back with a fresh posted date weeks later, or a role
// stays listed for months. Both are worth knowing: a repost can mean a stale or evergreen requisition,
// or a second chance at a role that was passed over.

import { normalizeCompanyName, titleFamily } from "./core/index.js";
import type { SeenEntry } from "./shared.js";

// Words that say where or how, not what: two postings differing only in these are the same role.
const STOP = new Set(["and", "the", "of", "for", "to", "in", "at", "a", "an", "remote", "hybrid", "onsite", "on", "site",
  "us", "usa", "uk", "new", "york", "nyc", "ny", "sf", "san", "francisco", "bay", "area", "la", "seattle", "boston", "austin", "chicago",
  "london", "dublin", "toronto", "emea", "amer", "americas", "apac", "east", "west", "coast", "central", "north", "south", "america"]);

export function titleTokens(title: string): Set<string> {
  return new Set(titleFamily(title).split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)));
}

export function titleSimilarity(a: string, b: string): number {
  const x = titleTokens(a), y = titleTokens(b);
  if (!x.size || !y.size) return 0;
  let inter = 0;
  for (const w of x) if (y.has(w)) inter++;
  return inter / (x.size + y.size - inter);
}

export interface Dupable { key: string; company: string; title: string; location: string | null; url: string | null; prescore: number }
export type Folded<T> = T & { alsoAt?: Array<{ title: string; location: string | null; url: string | null }> };

/**
 * Fold near-duplicates: same normalized company and title similarity >= threshold. The best-scored
 * posting stays; the others are listed under `alsoAt`. Input order doesn't matter.
 */
export function foldNearDuplicates<T extends Dupable>(items: T[], threshold = 0.8): { kept: Folded<T>[]; folded: number } {
  const sorted = [...items].sort((a, b) => b.prescore - a.prescore);
  const kept: Folded<T>[] = [];
  let folded = 0;
  for (const it of sorted) {
    const co = normalizeCompanyName(it.company);
    const home = kept.find((k) => normalizeCompanyName(k.company) === co && titleSimilarity(k.title, it.title) >= threshold);
    if (home) {
      (home.alsoAt ??= []).push({ title: it.title, location: it.location, url: it.url });
      folded++;
    } else kept.push({ ...it });
  }
  return { kept, folded };
}

export interface RepostVerdict { repost: boolean; longRunning: boolean; daysSinceFirst: number; note: string | null }

/**
 * Judge a sighting of a job already in seen.json.
 * - repost: the posted date is at least `gapDays` after we first saw it (the employer re-listed it).
 * - longRunning: we've seen it listed for `openDays` or more.
 */
export function repostVerdict(entry: SeenEntry, postedAt: string | null, now = new Date(), gapDays = 21, openDays = 60): RepostVerdict {
  const first = Date.parse(entry.first);
  const daysSinceFirst = Math.floor((now.getTime() - first) / 864e5);
  const posted = postedAt ? Date.parse(postedAt) : NaN;
  const repost = Number.isFinite(posted) && posted - first >= gapDays * 864e5;
  const longRunning = daysSinceFirst >= openDays;
  const note = repost
    ? `reposted: first seen ${entry.first.slice(0, 10)}, posted again ${new Date(posted).toISOString().slice(0, 10)}`
    : longRunning ? `listed for ${daysSinceFirst}+ days` : null;
  return { repost, longRunning, daysSinceFirst, note };
}
