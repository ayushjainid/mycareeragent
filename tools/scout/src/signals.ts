// Hiring signals: early signs a company is about to hire for a kind of role — a funding round, a
// product launch, a new office, a team announcement — read from the company's own RSS/Atom feeds.
// Categories and phrases live in data/signals.yaml so anyone can tune them.

import { politeFetch } from "./lib/robots.js";
import { baseFetch, readJson, reason, statePath, UA, writeJson } from "./shared.js";
import type { WatchCompany } from "./watch.js";

export interface FeedItem { title: string; link: string | null; date: string | null; summary: string }
export interface SignalRule { category: string; phrases: string[]; weight?: number }
export interface Signal extends FeedItem { company: string; categories: string[]; score: number; matched: string[] }

const decode = (s: string) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/<[^>]+>/g, " ")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();

const tag = (block: string, name: string) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(block);
  return m ? decode(m[1]!) : "";
};

/** RSS 2.0 <item> and Atom <entry>, enough for news and blog feeds. Never executes or follows anything. */
export function parseFeed(xml: string): FeedItem[] {
  const blocks = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  return blocks.map((b) => {
    const atomLink = /<link\b[^>]*href="([^"]+)"/i.exec(b)?.[1] ?? null;
    const link = tag(b, "link") || atomLink;
    const date = tag(b, "pubDate") || tag(b, "updated") || tag(b, "published") || tag(b, "dc:date") || null;
    const iso = date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : null;
    return { title: tag(b, "title"), link: link || null, date: iso, summary: (tag(b, "description") || tag(b, "summary") || tag(b, "content")).slice(0, 600) };
  }).filter((i) => i.title);
}

/** Which rule categories an item matches, and a score (sum of weights). Phrases match on word boundaries. */
export function classify(item: FeedItem, rules: SignalRule[]): { categories: string[]; score: number; matched: string[] } {
  const text = ` ${`${item.title} ${item.summary}`.toLowerCase().replace(/[^a-z0-9$€£%]+/g, " ")} `;
  const categories: string[] = [];
  const matched: string[] = [];
  let score = 0;
  for (const r of rules) {
    const hits = r.phrases.filter((p) => text.includes(` ${p.toLowerCase().replace(/[^a-z0-9$€£%]+/g, " ").trim()} `));
    if (hits.length) { categories.push(r.category); matched.push(...hits); score += r.weight ?? 1; }
  }
  return { categories, score, matched };
}

export async function runSignals(companies: WatchCompany[], rules: SignalRule[], maxAgeDays = 45) {
  const path = statePath("signals.json");
  const state = readJson<{ seen: string[] }>(path, { seen: [] });
  const seen = new Set(state.seen);
  const f = politeFetch(baseFetch);
  const signals: Signal[] = [];
  const log: string[] = [];
  for (const c of companies) {
    for (const url of c.feeds ?? []) {
      try {
        const r = await f(url, { headers: { "user-agent": UA, accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" } });
        if (!r.ok) { await r.body?.cancel().catch(() => {}); log.push(`${c.name}: ${url} HTTP ${r.status}`); continue; }
        const items = parseFeed(await r.text());
        let n = 0;
        for (const it of items) {
          const id = it.link ?? `${c.name}|${it.title}`;
          if (seen.has(id)) continue;
          seen.add(id);
          if (it.date && Date.now() - Date.parse(it.date) > maxAgeDays * 864e5) continue;
          const k = classify(it, rules);
          if (k.categories.length) { signals.push({ ...it, company: c.name, ...k }); n++; }
        }
        log.push(`${c.name}: ${items.length} items, ${n} new signal${n === 1 ? "" : "s"}`);
      } catch (e) {
        log.push(`${c.name}: ${url} ${reason(e)}`);
      }
    }
  }
  writeJson(path, { seen: [...seen].slice(-5000), last: new Date().toISOString() });
  signals.sort((a, b) => b.score - a.score || (b.date ?? "").localeCompare(a.date ?? ""));
  // The latest run's findings, merged with recent ones, for /digest and /signals to read back.
  const latestPath = statePath("signals-latest.json");
  const prior = readJson<{ signals: Signal[] }>(latestPath, { signals: [] }).signals
    .filter((s) => !s.date || Date.now() - Date.parse(s.date) < maxAgeDays * 864e5);
  writeJson(latestPath, { updated: new Date().toISOString(), signals: [...signals, ...prior].slice(0, 200) });
  return { signals, log };
}
