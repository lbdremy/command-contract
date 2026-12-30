import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { runner } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";

// Acceptance tests of the environment gains: one per new conformance case, and one per existing
// case whose expectation the gains change. A runner that ignores the gains' contract fields
// holds none of them.
const report = await Effect.runPromise(conformance(runner));

/** Whether the case held and why not; `held` is `undefined` when no case has the id. */
interface Found {
  readonly held: boolean | undefined;
  readonly why: string | undefined;
}

const verdictOf = (id: string): Found => {
  const entry = report.cases.find((each) => each.id === id);
  return { held: entry?.held, why: entry?.why };
};

describe("Commander's runner holds the environment gains", () => {
  test.each([
    "env.program-decoded",
    "env.program-refused",
    "program.preflight-order",
    "program.preflight-value",
    "env.program-free",
    "catalogue.env",
    "help.environment",
    "usage.program-env",
    "usage.command-env",
    "flags.env-backed",
    "program.guard",
    "catalogue.command",
    "catalogue.program",
  ])("%s holds", (id) => {
    expect(verdictOf(id)).toStrictEqual({ held: true, why: undefined });
  });
});
