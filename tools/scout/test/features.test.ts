import { describe, expect, it } from "vitest";
import type { NormalizedJob } from "../src/core/index.js";
import { foldNearDuplicates, repostVerdict, titleSimilarity } from "../src/dedupe.js";
import { gapMarkdown, skillGaps } from "../src/gaps.js";
import { fromGenericCsv, fromGoogleCsv, importLinkedIn, matchTargets, mergeContacts, warmth } from "../src/referrals.js";
import { classify, parseFeed } from "../src/signals.js";
import { newMatches, placeMatches, titleMatches } from "../src/watch.js";

const job = (title: string, loc: string | null = "New York, NY", remote = "onsite"): NormalizedJob =>
  ({ title, locationText: loc, remoteType: remote, applyUrl: `https://x.test/${encodeURIComponent(title)}`, postedAt: null, descriptionText: "", pay: null } as unknown as NormalizedJob);

describe("dedupe", () => {
  it("scores title similarity on families, ignoring level words", () => {
    expect(titleSimilarity("Senior Forward Deployed Engineer", "Forward Deployed Engineer, NYC")).toBeGreaterThanOrEqual(0.8);
    expect(titleSimilarity("Forward Deployed Engineer", "Account Executive")).toBe(0);
  });

  it("folds one company's per-city copies of a role, keeping the best scored", () => {
    const items = [
      { key: "a", company: "Acme Inc", title: "Forward Deployed Engineer - NYC", location: "New York", url: "u1", prescore: 50 },
      { key: "b", company: "ACME", title: "Forward Deployed Engineer (SF)", location: "San Francisco", url: "u2", prescore: 70 },
      { key: "c", company: "Acme", title: "Product Designer", location: "New York", url: "u3", prescore: 40 },
      { key: "d", company: "Other", title: "Forward Deployed Engineer", location: "Remote", url: "u4", prescore: 60 },
    ];
    const { kept, folded } = foldNearDuplicates(items);
    expect(folded).toBe(1);
    expect(kept.map((k) => k.key)).toEqual(["b", "d", "c"]);
    expect(kept[0]!.alsoAt).toEqual([{ title: "Forward Deployed Engineer - NYC", location: "New York", url: "u1" }]);
  });

  it("flags reposts and long-running listings", () => {
    const e = { first: "2026-09-01T00:00:00Z", status: "ranked", title: "t", company: "c", url: null };
    const now = new Date("2026-11-28T00:00:00Z");
    expect(repostVerdict(e, "2026-11-20T00:00:00Z", now)).toMatchObject({ repost: true, longRunning: true });
    expect(repostVerdict(e, "2026-09-05T00:00:00Z", now)).toMatchObject({ repost: false, longRunning: true });
    expect(repostVerdict({ ...e, first: "2026-11-20T00:00:00Z" }, null, now)).toMatchObject({ repost: false, longRunning: false, note: null });
  });
});

describe("watch", () => {
  it("matches role phrases on whole words, with plurals, and honours excludes", () => {
    expect(titleMatches("Forward Deployed Engineer, Applied AI", ["forward deployed"])).toBe(true);
    expect(titleMatches("Solutions Architects - GenAI", ["solutions architect"])).toBe(true);
    expect(titleMatches("Forward Deployed Engineering Manager", ["forward deployed"], ["manager"])).toBe(false);
    expect(titleMatches("Deployment Engineer", ["forward deployed"])).toBe(false);
  });

  it("keeps US and remote roles for a US watchlist", () => {
    expect(placeMatches(job("x", "San Francisco, CA"), ["US"])).toBe(true);
    expect(placeMatches(job("x", "London, UK"), ["US"])).toBe(false);
    expect(placeMatches(job("x", null, "remote"), ["US"])).toBe(true);
  });

  it("alerts once per new matching role", () => {
    const known = new Set<string>();
    const w = { roles: ["forward deployed"], countries: ["US"], companies: [] };
    const c = { name: "Acme", tier: 1 };
    const jobs = [job("Forward Deployed Engineer"), job("Recruiter"), job("Forward Deployed Engineer", "London, UK")];
    expect(newMatches(c, jobs, w, known)).toHaveLength(1);
    expect(newMatches(c, jobs, w, known)).toHaveLength(0);
  });
});

describe("signals", () => {
  const rss = `<?xml version="1.0"?><rss><channel>
    <item><title>Acme raises $200M Series C to expand enterprise AI</title><link>https://acme.test/news/series-c</link><pubDate>Tue, 25 Nov 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>We're <b>hiring</b> forward deployed engineers.</p>]]></description></item>
    <item><title>Quarterly webinar recap</title><link>https://acme.test/news/webinar</link></item>
  </channel></rss>`;
  const atom = `<feed><entry><title>Introducing Acme Agents</title><link href="https://acme.test/blog/agents"/><updated>2026-11-26T00:00:00Z</updated><summary>Now generally available.</summary></entry></feed>`;
  const rules = [
    { category: "funding", phrases: ["series c", "raises"], weight: 3 },
    { category: "launch", phrases: ["introducing", "generally available"], weight: 2 },
    { category: "hiring", phrases: ["hiring", "forward deployed"], weight: 3 },
  ];

  it("reads RSS and Atom without following anything", () => {
    const items = [...parseFeed(rss), ...parseFeed(atom)];
    expect(items.map((i) => i.link)).toEqual(["https://acme.test/news/series-c", "https://acme.test/news/webinar", "https://acme.test/blog/agents"]);
    expect(items[0]!.summary).toBe("We're hiring forward deployed engineers.");
    expect(items[2]!.date).toBe("2026-11-26T00:00:00.000Z");
  });

  it("classifies by phrase and weights", () => {
    const [a, b] = parseFeed(rss);
    expect(classify(a!, rules)).toMatchObject({ categories: ["funding", "hiring"], score: 6 });
    expect(classify(b!, rules).score).toBe(0);
  });
});

describe("referrals", () => {
  const li = `Notes:\n"When exporting your connection data..."\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nJane,Doe,https://www.linkedin.com/in/janedoe,,Databricks,Solutions Architect,12 Mar 2024\nRaj,K,https://www.linkedin.com/in/rajk,raj@x.test,Google Cloud,Recruiter,01 Jan 2019\n`;
  const google = `First Name,Last Name,Organization Name,Organization Title,E-mail 1 - Value\nAnn,Lee,Anthropic,Engineer,ann@a.test\n`;
  const generic = `name,company,email,title,last_contact,messages\nBo Chen,Databricks,,Staff Engineer,2026-10-01,4\n`;

  it("imports all three formats and merges by key", () => {
    const a = importLinkedIn(li).contacts;
    const g = fromGoogleCsv(google);
    const c = fromGenericCsv(generic);
    expect(a.map((x) => x.companyNorm)).toEqual(["DATABRICKS", "GOOGLE CLOUD"]);
    expect(g[0]).toMatchObject({ name: "Ann Lee", company: "Anthropic", email: "ann@a.test" });
    expect(mergeContacts(a, g, c, g)).toHaveLength(4);
  });

  it("matches targets (prefix-aware), warmest first, with a draft ask", () => {
    const all = mergeContacts(importLinkedIn(li).contacts, fromGenericCsv(generic));
    const now = new Date("2026-11-28");
    const m = matchTargets(all, [{ company: "Databricks", role: "Solutions Architect" }, { company: "Google" }, { company: "Nobody" }], "Ayush", now);
    expect(m.map((x) => x.company)).toEqual(["Databricks", "Google"]);
    expect(m[0]!.contacts[0]!.name).toBe("Bo Chen");
    expect(m[0]!.contacts[0]!.ask).toContain("Solutions Architect role at Databricks");
    expect(warmth(all.find((x) => x.name === "Raj K")!, now)).toBe(20);
  });
});

describe("gaps", () => {
  it("counts skills across postings and marks what the CV lacks", () => {
    const posts = [
      { title: "Forward Deployed Engineer", text: "Python, Kubernetes and TypeScript. Experience with AWS.", fit: 80 },
      { title: "Forward Deployed Engineer", text: "Python and TypeScript required.", fit: 70 },
      { title: "Solutions Architect", text: "AWS, Python.", fit: null },
    ];
    const r = skillGaps(posts, "skills: [Python, Kubernetes]");
    const by = Object.fromEntries(r.rows.map((x) => [x.skill, x]));
    expect(by.python).toMatchObject({ postings: 3, inCv: true });
    expect(by.typescript).toMatchObject({ postings: 2, inCv: false });
    expect(r.rows[0]!.inCv).toBe(false); // gaps first
    expect(gapMarkdown(r)).toContain("| typescript | **no** | 2 (67%)");
  });
});
