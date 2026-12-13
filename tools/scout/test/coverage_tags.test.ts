import { describe, expect, test } from "vitest";
import { roleKind, roleTags } from "../src/core/roleTags";
import { coverageRows, recheckRole, recordStatus, type BoardStatusFile } from "../src/coverage";
import { applyEmailHistory, warmth, type Contact } from "../src/referrals";
import { sponsorLookup, permRecord } from "../src/shared";
import type { NormalizedJob } from "../src/core";

describe("role tags", () => {
  test("travel, office days, quota and data plumbing", () => {
    const t = roleTags(`About the role\nYou'll travel up to 50% to customer sites.\nThis role is in office 3 days a week.\n` +
      `Build ETL pipelines, data warehouse migrations, Airflow and SQL. Some LLM work.\nCompensation includes commission (OTE).`);
    expect(t.travelPct).toBe(50);
    expect(t.travelLine).toContain("travel up to 50%");
    expect(t.officeDays).toBe(3);
    expect(t.quota).toBeTruthy();
    expect(t.dataPlumbing).toBeGreaterThan(0.6);
  });
  test("ranges take the top, and AI-application work reads as low plumbing", () => {
    const t = roleTags("Travel 25-40% of the time. Build agents, RAG, evals and LLM copilots with customers; prompt engineering.");
    expect(t.travelPct).toBe(40);
    expect(t.dataPlumbing).toBeLessThan(0.3);
    expect(t.quota).toBeNull();
  });
  test("nothing said means null, not zero", () => {
    const t = roleTags("Build great software.");
    expect(t.travelPct).toBeNull();
    expect(t.officeDays).toBeNull();
    expect(t.dataPlumbing).toBeNull();
  });
  test("role kinds", () => {
    expect(roleKind("Forward Deployed Engineer, AI")).toBe("forward-deployed");
    expect(roleKind("Senior Solutions Architect")).toBe("solutions");
    expect(roleKind("Applied AI Engineer")).toBe("ml-ai");
    expect(roleKind("Senior Software Engineer II")).toBe("software");
    expect(roleKind("Head of Marketing")).toBe("other");
  });
});

describe("sponsor lookup", () => {
  test("known names are found; unknown names are 'not found', not 'zero'", () => {
    const g = sponsorLookup("Google", "US")!;
    expect(g.matched).toBe(true);
    expect(g.filings).toBeGreaterThan(100);
    const x = sponsorLookup("Zzyzx Imaginary Robotics", "US")!;
    expect(x.matched).toBe(false);
    expect(x.filings).toBe(0);
  });
  test("aliases from companies.csv are tried", () => {
    const d = sponsorLookup("Databricks", "US")!;
    expect(d.matched).toBe(true);
  });
  test("PERM record by role kind is attached when asked", () => {
    const p = permRecord("Databricks", "software");
    expect(p).not.toBeNull();
    expect(p!.cases).toBeGreaterThan(0);
  });
});

describe("coverage", () => {
  test("states and fallbacks", () => {
    let st: BoardStatusFile = {};
    st = recordStatus(st, "greenhouse", "ok", true, 120, null, "2026-12-13T00:00:00Z");
    st = recordStatus(st, "workday", "wd", false, 0, "HTTP 429 slow down", "2026-12-13T00:00:00Z");
    st = recordStatus(st, "workday", "wd", false, 0, "HTTP 429 slow down", "2026-12-14T00:00:00Z");
    expect(st["workday:wd"]!.fails).toBe(2);
    const rows = coverageRows([
      { name: "Good", vendor: "greenhouse", board: "ok", domain: "good.com", tier: 1, watch: true },
      { name: "Busy", vendor: "workday", board: "wd", domain: "busy.com", tier: 1, watch: true },
      { name: "Custom", vendor: null, board: null, domain: "custom.com", tier: 2, watch: true },
      { name: "New", vendor: "ashby", board: "new", domain: null, tier: 3, watch: true },
    ], st);
    const by = Object.fromEntries(rows.map((r) => [r.name, r]));
    expect(by.Good!.state).toBe("read");
    expect(by.Good!.fallback).toBeNull();
    expect(by.Busy!.state).toBe("failing");
    expect(by.Busy!.fallback).toMatch(/job alerts on its careers site \(busy\.com\)/);
    expect(by.Busy!.fallback).toMatch(/Don't work around it/);
    expect(by.Custom!.state).toBe("no board");
    expect(by.New!.state).toBe("unknown");
  });
});

describe("recheck", () => {
  const job = (title: string, url: string) => ({ title, applyUrl: url } as unknown as NormalizedJob);
  const tracked = { key: "x__fde", company: "X", role: "Forward Deployed Engineer", status: "Applied", url: "https://boards.greenhouse.io/x/jobs/4400123" };
  test("open, reposted, closed, unknown", () => {
    expect(recheckRole(tracked, [job("Forward Deployed Engineer", "https://boards.greenhouse.io/x/jobs/4400123")], true).state).toBe("open");
    const re = recheckRole(tracked, [job("Forward Deployed Engineer", "https://boards.greenhouse.io/x/jobs/4500999")], true);
    expect(re.state).toBe("reposted");
    expect(re.newUrl).toContain("4500999");
    expect(recheckRole(tracked, [job("Designer", "https://boards.greenhouse.io/x/jobs/1234567")], true).state).toBe("closed");
    expect(recheckRole(tracked, [], false).state).toBe("unknown");
  });
});

describe("email history warms contacts", () => {
  const c: Contact = { key: "a", name: "Sam Lee", firstName: "Sam", company: "Beta", companyNorm: "BETA", title: "Engineer", email: "sam@beta.com",
    profileUrl: null, source: "linkedin", since: "2019-01-01", messages: 0, lastContact: null };
  test("two-way recent email beats an old connection", () => {
    const now = new Date("2026-12-13");
    const [w] = applyEmailHistory([c], [{ email: "sam@beta.com", sent: 4, received: 3, last: "2026-11-20" }]);
    expect(warmth(w!, now)).toBeGreaterThan(warmth(c, now) + 40);
    const [byName] = applyEmailHistory([{ ...c, email: null }], [{ email: "s.lee@gmail.com", name: "Sam Lee", sent: 1, received: 0, last: "2025-01-01" }]);
    expect(byName!.email).toBe("s.lee@gmail.com");
  });
});
