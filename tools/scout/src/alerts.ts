// Job-alert emails as a job source. The user's own alert emails (LinkedIn, Indeed, Built In, Wellfound,
// Glassdoor, Google, or any board) are saved from Gmail as .html/.txt/.eml files; this reads the jobs out
// of them. LinkedIn and other aggregator links are never fetched: each job is matched to the employer's
// own posting through freehire, and /apply works from that.

import { normalizeCompanyName } from "./core/index.js";

export interface AlertJob { source: string; title: string; company: string | null; location: string | null; link: string; fetchable: boolean }

const SOURCES: Array<[RegExp, string, boolean]> = [
  // [link pattern, source, may we fetch the link]
  [/linkedin\.com\/(comm\/)?jobs\/view\//i, "linkedin", false],
  [/indeed\.com\/(rc\/clk|pagead\/clk|viewjob|m\/viewjob)/i, "indeed", false],
  [/builtin(nyc|sf|la|chicago|austin|boston|seattle|colorado)?\.com\/job\//i, "builtin", false],
  [/wellfound\.com\/(jobs|l)\//i, "wellfound", false],
  [/glassdoor\.[a-z.]+\/(partner\/jobListing|job-listing|Job\/)/i, "glassdoor", false],
  [/ziprecruiter\.com\/(jobs|c\/|k\/)/i, "ziprecruiter", false],
  [/(greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|smartrecruiters\.com|workable\.com)\//i, "employer-ats", true],
];

const decode = (s: string) => s
  .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#x27;/g, "'").replace(/&middot;|&#183;/g, "·");

/** Quoted-printable bodies (raw .eml) use =\n soft breaks and =3D escapes. */
export function unQuotedPrintable(s: string): string {
  if (!/=\r?\n|=3D/i.test(s)) return s;
  return s.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

/** Email HTML (or text) to lines, with each link kept as ⟦url⟧ in front of its text. */
export function toLines(raw: string): string[] {
  let s = unQuotedPrintable(raw);
  s = s.replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, " ");
  s = s.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => `\n⟦${decode(href)}⟧${text}\n`);
  s = s.replace(/<(br|\/p|\/div|\/tr|\/td|\/li|\/h\d|\/table)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  // Plain-text emails: "Title\nhttps://…" or "Title (https://…)"
  s = s.replace(/(^|[\s(<])(https?:\/\/[^\s<>()"']+)/g, (_, sp, u) => `${sp}⟦${u.replace(/[)>\].,]+$/, "")}⟧`);
  return decode(s).split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function classify(url: string): { source: string; fetchable: boolean } | null {
  for (const [re, source, fetchable] of SOURCES) if (re.test(url)) return { source, fetchable };
  return null;
}

const NOISE = /^(view job|apply( now)?|see (all )?(more )?jobs|easy apply|new|promoted|actively recruiting|be an early applicant|save|unsubscribe|\d+ (connections?|alumni|applicants?).*|.*\bago$|.*\$[\d,]+.*)$/i;
const SPLIT = /\s+[·•|–—-]\s+/;

/**
 * Jobs in one alert email. A job is a link to a known job page; its title is the link text (or the
 * line before a bare link), and the next one or two plain lines carry company and location.
 */
export function parseAlertEmail(raw: string): AlertJob[] {
  const lines = toLines(raw);
  const out: AlertJob[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    // "⟦url⟧Title" (HTML link), "Title (⟦url⟧)" (plain text), or "⟦url⟧" under a title line.
    const m = /^(.*?)⟦([^⟧]+)⟧(.*)$/.exec(lines[i]!);
    if (!m) continue;
    const link = m[2]!;
    const kind = classify(link);
    if (!kind) continue;
    let title = m[3]!.replace(/⟦[^⟧]*⟧/g, "").replace(/^[)\]\s]+/, "").trim();
    if (!title && m[1]!.trim()) title = m[1]!.replace(/[\s([]+$/, "").trim();
    if (!title || NOISE.test(title)) {
      const prev = lines[i - 1] ?? "";
      if (prev && !prev.startsWith("⟦") && !NOISE.test(prev)) title = prev;
    }
    if (!title || NOISE.test(title) || title.length > 140) continue;
    const rest: string[] = [];
    for (let j = i + 1; j < lines.length && rest.length < 2; j++) {
      const l = lines[j]!;
      if (l.startsWith("⟦")) {
        const text = l.replace(/^⟦[^⟧]+⟧/, "").replace(/^[·•|–—-]\s*/, "").trim();
        if (classify(l.slice(1, l.indexOf("⟧")))) break;  // the next job
        if (text && !NOISE.test(text)) rest.push(text);  // company names are often links to company pages
        continue;
      }
      const clean = l.replace(/^[·•|–—-]\s*/, "");
      if (clean && !NOISE.test(clean)) rest.push(clean);
    }
    let company: string | null = null, location: string | null = null;
    if (rest[0] && SPLIT.test(rest[0])) [company, location] = rest[0].split(SPLIT, 2).map((x) => x.trim()) as [string, string];
    else { company = rest[0] ?? null; location = rest[1] ?? null; }
    if (location && (SPLIT.test(location) || location.length > 80)) location = location.split(SPLIT)[0]!.trim();
    const key = `${normalizeCompanyName(company ?? "")}|${title.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ source: kind.source, title, company, location, link, fetchable: kind.fetchable });
  }
  return out;
}
