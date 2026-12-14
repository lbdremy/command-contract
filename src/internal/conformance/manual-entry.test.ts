import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { runner } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";

// Acceptance tests of the manual entry: one per new conformance case.
const report = await Effect.runPromise(conformance(runner));

/** Whether the case held and why not; `held` is `undefined` when no case has the id. */
const verdictOf = (id: string): { held: boolean | undefined; why: string | undefined } => {
  const entry = report.cases.find((each) => each.id === id);
  return { held: entry?.held, why: entry?.why };
};

describe("Commander's runner holds the manual entry", () => {
  test.each(["usage.manual-entry", "usage.manual-entry-empty"])("%s holds", (id) => {
    expect(verdictOf(id)).toStrictEqual({ held: true, why: undefined });
  });
});
