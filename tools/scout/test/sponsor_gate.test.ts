import { describe, expect, test } from "vitest";
import { eligibilityGate, postingSignals } from "../src/core/gates";
import { fetchAmazon } from "../src/ats/sites";

describe("no-sponsorship gate", () => {
  const text = "Platform work.\nApplicants must be authorized to work in the US without sponsorship now or in the future.";
  test("fails people who need a visa or a transfer, quoting the line", () => {
    for (const s of ["needs_sponsorship", "work_visa"] as const) {
      const g = eligibilityGate(postingSignals(text), s);
      expect(g.verdict).toBe("FAIL");
      expect(g.notes[0]).toContain("without sponsorship");
    }
  });
  test("passes citizens and permanent residents; flags an unknown status", () => {
    expect(eligibilityGate(text, "citizen").verdict).toBe("PASS");
    expect(eligibilityGate(text, "permanent_resident").verdict).toBe("PASS");
    expect(eligibilityGate(text, null).verdict).toBe("FLAG");
  });
  test("a posting that sponsors is untouched", () => {
    expect(eligibilityGate("We sponsor visas. Visa sponsorship is available.", "needs_sponsorship").verdict).toBe("PASS");
  });
});

test("a board that never answers is a failure, not an empty board", async () => {
  const f = (async () => new Response("nope", { status: 404 })) as typeof fetch;
  await expect(fetchAmazon("amazon", { fetcher: f, gapMs: 0 })).rejects.toThrow();
});
