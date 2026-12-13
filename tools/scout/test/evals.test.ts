// The deterministic half of the ranking evals (evals/rank): gates and role tags on fixed postings.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { eligibilityGate, postingSignals, roleKind, roleTags } from "../src/core";

const DIR = join(__dirname, "..", "..", "..", "evals", "rank");
interface Case { id: string; gate: string; kind: string; travel?: number; office?: number; quota?: boolean; plumbing_min?: number; band: [number, number] }
const cases = parse(readFileSync(join(DIR, "expected.yaml"), "utf8")) as Case[];

describe("ranking evals: gates and tags", () => {
  for (const c of cases) {
    test(c.id, () => {
      const text = readFileSync(join(DIR, "postings", `${c.id}.md`), "utf8");
      const title = text.split("\n")[0]!.replace(/^#\s*/, "");
      expect(eligibilityGate(postingSignals(text), "needs_sponsorship").verdict, "gate").toBe(c.gate);
      expect(roleKind(title), "kind").toBe(c.kind);
      const t = roleTags(text);
      if (c.travel !== undefined) expect(t.travelPct, "travel").toBe(c.travel);
      if (c.office !== undefined) expect(t.officeDays, "office").toBe(c.office);
      if (c.quota) expect(t.quota, "quota").toBeTruthy();
      if (c.plumbing_min !== undefined) expect(t.dataPlumbing ?? 0, "plumbing").toBeGreaterThanOrEqual(c.plumbing_min);
    });
  }
});
