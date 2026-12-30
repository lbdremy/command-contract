import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { runner } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";

// The conformance cases that need no runner (the contract's own usage spec). The acceptance
// test conformance.test.ts skips the same ids, which it wrote against the stub runner the package
// replaced; they are checked here against the runner.
const CONTRACT_ONLY: readonly string[] = [
  "usage.complete-nodes",
  "usage.json-schema-listing",
  "usage.program-exits",
];

const report = await Effect.runPromise(conformance(runner));

interface Found {
  readonly id: string;
  readonly held: boolean | undefined;
  readonly why: string | undefined;
}

/** The case's id, whether it held and why not; `held` is `undefined` when no case has the id. */
const verdictOf = (id: string): Found => {
  const entry = report.cases.find((each) => each.id === id);
  return { id, held: entry?.held, why: entry?.why };
};

describe("the conformance cases that hold on the contract alone", () => {
  test.each(CONTRACT_ONLY)("%s holds", (id) => {
    expect(verdictOf(id)).toStrictEqual({ id, held: true, why: undefined });
  });
});
