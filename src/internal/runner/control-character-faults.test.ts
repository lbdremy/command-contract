// Runners that each break one rule on control characters, and the cases that fail for it.
import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { runner as commander } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";
import type { Runner } from "../../index.ts";

/** The package's runner, every text it writes on either stream rewritten. */
const rewriting =
  (rewrite: (text: string) => string): Runner["run"] =>
  (program, io) =>
    commander.run(program, {
      ...io,
      out: { ...io.out, write: (text) => io.out.write(rewrite(text)) },
      err: { ...io.err, write: (text) => io.err.write(rewrite(text)) },
    });

/** The escapes of DEL, the C1 controls and the bidirectional controls, as JSON holds them. */
const ESCAPES = /\\u(?<digits>007f|00[89][\da-f]|061c|200[ef]|202[a-e]|206[6-9])/gu;

const unescaped = (text: string): string =>
  text.replaceAll(ESCAPES, (_, digits: string) =>
    String.fromCodePoint(Number.parseInt(digits, 16)),
  );

/** Leaves the characters raw in JSON, as `JSON.stringify` writes them. */
const rawInJson = rewriting(unescaped);

const faulty: readonly (readonly [string, Runner, readonly string[]])[] = [
  ["raw characters in JSON", { run: rawInJson }, ["json.control-characters"]],
];

describe("the suite catches a runner that lets a control character through", () => {
  const rows = faulty.map(([fault, runner, ids]) => ({
    fault,
    runner,
    ids,
    failing: ids.join(" and "),
  }));
  test.each(rows)("$fault: fails $failing alone", async ({ runner, ids }) => {
    const report = await Effect.runPromise(conformance(runner));
    const failed = report.cases.filter((entry) => !entry.held);
    expect(failed.map((entry) => entry.id)).toStrictEqual(ids);
    expect(report.held).toBe(report.cases.length - ids.length);
  });
});
