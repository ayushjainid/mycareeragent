// Referral finder: the user's own contacts, matched to the companies they're applying to.
// Inputs are files the user exports themselves — never scraped:
//   LinkedIn: Settings > Data privacy > Get a copy of your data > Connections (+ messages) -> Connections.csv
//   Google Contacts: contacts.google.com > Export > Google CSV
//   Anything else: a CSV with name, company, email, title (alumni lists, past colleagues, Gmail correspondents)

import { draftReferralAsk, normalizeCompanyName, parseCsv, parseLinkedInExport, type LinkedInConnection } from "./core/index.js";

export interface Contact {
  key: string; name: string; firstName: string; company: string | null; companyNorm: string | null; title: string | null;
  email: string | null; profileUrl: string | null; source: "linkedin" | "google" | "csv"; since: string | null;
  messages: number; lastContact: string | null;
}

export function fromLinkedIn(conns: LinkedInConnection[]): Contact[] {
  return conns.map((c) => ({ key: c.key, name: c.fullName, firstName: c.firstName, company: c.companyName, companyNorm: c.companyNorm,
    title: c.position, email: c.email, profileUrl: c.profileUrl, source: "linkedin", since: c.connectedOn, messages: c.messagesCount, lastContact: c.lastMessageAt }));
}

function table(csv: string): { head: string[]; rows: string[][] } {
  const rows = parseCsv(csv).filter((r) => r.some((c) => c.trim()));
  return { head: (rows[0] ?? []).map((h) => h.trim().toLowerCase()), rows: rows.slice(1) };
}

/** Google Contacts "Google CSV" export, old and new column names. */
export function fromGoogleCsv(csv: string): Contact[] {
  const { head, rows } = table(csv);
  const col = (...names: string[]) => names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1;
  const [first, last, name, org, title, email] = [
    col("first name", "given name"), col("last name", "family name"), col("name"),
    col("organization name", "organization 1 - name"), col("organization title", "organization 1 - title"), col("e-mail 1 - value", "email 1 - value"),
  ];
  return rows.map((r) => {
    const full = (name >= 0 && r[name]?.trim()) || `${r[first] ?? ""} ${r[last] ?? ""}`.trim();
    const company = (org >= 0 && r[org]?.trim()) || null;
    const mail = (email >= 0 && r[email]?.trim()) || null;
    return { key: mail ? `mail:${mail.toLowerCase()}` : `name:${full.toLowerCase()}`, name: full, firstName: (r[first] ?? full.split(" ")[0] ?? "").trim(),
      company, companyNorm: company ? normalizeCompanyName(company) || null : null, title: (title >= 0 && r[title]?.trim()) || null, email: mail,
      profileUrl: null, source: "google" as const, since: null, messages: 0, lastContact: null };
  }).filter((c) => c.name);
}

/** Generic CSV: columns name (or first/last), company, email, title, last_contact, messages. */
export function fromGenericCsv(csv: string): Contact[] {
  const { head, rows } = table(csv);
  const i = (n: string) => head.indexOf(n);
  return rows.map((r) => {
    const full = (r[i("name")] ?? `${r[i("first")] ?? r[i("first name")] ?? ""} ${r[i("last")] ?? r[i("last name")] ?? ""}`).trim();
    const company = r[i("company")]?.trim() || null;
    const email = r[i("email")]?.trim() || null;
    return { key: email ? `mail:${email.toLowerCase()}` : `name:${full.toLowerCase()}`, name: full, firstName: full.split(" ")[0] ?? full,
      company, companyNorm: company ? normalizeCompanyName(company) || null : null, title: r[i("title")]?.trim() || null, email,
      profileUrl: r[i("url")]?.trim() || null, source: "csv" as const, since: null, messages: Number(r[i("messages")] ?? 0) || 0,
      lastContact: r[i("last_contact")]?.trim() || null };
  }).filter((c) => c.name);
}

export function importLinkedIn(connectionsCsv: string, messagesCsv?: string | null) {
  const r = parseLinkedInExport(connectionsCsv, messagesCsv);
  return { contacts: fromLinkedIn(r.connections), warnings: r.warnings, skipped: r.skipped };
}

/** Merge by key; later sources fill gaps but never overwrite a known value. */
export function mergeContacts(...lists: Contact[][]): Contact[] {
  const by = new Map<string, Contact>();
  for (const list of lists) for (const c of list) {
    const cur = by.get(c.key);
    if (!cur) { by.set(c.key, c); continue; }
    for (const k of Object.keys(c) as Array<keyof Contact>) if ((cur[k] === null || cur[k] === "" || cur[k] === 0) && c[k]) (cur as unknown as Record<string, unknown>)[k] = c[k];
  }
  return [...by.values()];
}

/** One person's email history with the user, counted from Gmail (read-only) into me/network/email_history.csv. */
export interface EmailHistory { email: string; name?: string; sent: number; received: number; last: string | null }

/**
 * People you've actually emailed are warmer than an old connection: fold the email history into the
 * contacts (matched by email, else by full name). Two-way threads count most.
 */
export function applyEmailHistory(contacts: Contact[], history: EmailHistory[]): Contact[] {
  const byEmail = new Map(history.filter((h) => h.email).map((h) => [h.email.toLowerCase(), h]));
  const byName = new Map(history.filter((h) => h.name).map((h) => [h.name!.toLowerCase().trim(), h]));
  return contacts.map((c) => {
    const h = (c.email && byEmail.get(c.email.toLowerCase())) || byName.get(c.name.toLowerCase().trim());
    if (!h) return c;
    const twoWay = h.sent > 0 && h.received > 0;
    const extra = Math.min(h.sent, 10) + Math.min(h.received, 10) + (twoWay ? 3 : 0);
    const last = [c.lastContact, h.last].filter(Boolean).sort().pop() ?? null;
    return { ...c, messages: c.messages + extra, lastContact: last, email: c.email ?? h.email };
  });
}

/** Warmth for ordering: talked recently > talked once > connected long ago. 0-100. */
export function warmth(c: Contact, now = new Date()): number {
  let s = Math.min(40, c.messages * 8);
  if (c.lastContact) {
    const days = (now.getTime() - Date.parse(c.lastContact)) / 864e5;
    s += days < 90 ? 40 : days < 365 ? 25 : days < 1095 ? 10 : 0;
  }
  if (c.email) s += 10;
  if (c.title && /recruit|talent|hiring|people partner/i.test(c.title)) s += 10;
  return Math.min(100, Math.round(s));
}

export interface Target { company: string; role?: string; url?: string | null }
export interface Match { company: string; role: string | null; contacts: Array<Contact & { warmth: number; ask: string }> }

/** Contacts at each target company (normalized name, or a name starting with it: "Google" ~ "Google Cloud"). */
export function matchTargets(contacts: Contact[], targets: Target[], senderName: string, now = new Date()): Match[] {
  const out: Match[] = [];
  for (const t of targets) {
    const norm = normalizeCompanyName(t.company);
    if (!norm) continue;
    const people = contacts.filter((c) => c.companyNorm && (c.companyNorm === norm || c.companyNorm.startsWith(`${norm} `)));
    if (!people.length) continue;
    out.push({
      company: t.company, role: t.role ?? null,
      contacts: people.map((c) => {
        const w = warmth(c, now);
        return { ...c, warmth: w, ask: draftReferralAsk({ contactFirstName: c.firstName, company: t.company, role: t.role ?? "open", jobUrl: t.url ?? null, senderName, warm: w >= 40 }) };
      }).sort((a, b) => b.warmth - a.warmth).slice(0, 8),
    });
  }
  return out.sort((a, b) => (b.contacts[0]?.warmth ?? 0) - (a.contacts[0]?.warmth ?? 0));
}
