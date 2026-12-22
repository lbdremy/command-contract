// A command's exit codes, said twice from one source: the `Exit codes:` block of its `--help` and
// the `exit_code` nodes of its usage spec. The help is unchanged, and the two agree.
import { Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";
import { defineCommand, defineProgram, strip } from "../../index.ts";
import type { Command, Program } from "../../index.ts";
import { call } from "./testing/memory-io.ts";

const HELP_LINE = /^\s*(?<code>\d+)\s+(?<label>.*)$/u;
const NODE_LINE = /^\s+exit_code (?<code>\d+) "(?<label>.*)"$/u;

function never(): boolean {
  return false;
}

/** A command answering nothing, with the codes it declares. */
function coded(
  name: string,
  exits: Readonly<Record<string, number>>,
  verdicts: readonly number[] = [],
): Command {
  const byCode: Record<number, () => boolean> = {};
  for (const code of verdicts) {
    byCode[code] = never;
  }
  return defineCommand({
    name,
    summary: `the ${name} command`,
    input: {},
    output: strip(Schema.String),
    exits,
    verdicts: byCode,
    run: () => Effect.succeed("x"),
    render: (value) => value,
  });
}

const textOf = (lines: readonly string[]): string => lines.join("");

/** The (code, label) pairs of the `Exit codes:` block of a help text. */
function pairsOfHelp(help: string): readonly (readonly [number, string])[] {
  const lines = help.split("\n");
  const start = lines.indexOf("Exit codes:");
  const pairs: (readonly [number, string])[] = [];
  for (const line of lines.slice(start + 1)) {
    const found = HELP_LINE.exec(line)?.groups;
    if (found?.["code"] === undefined || found["label"] === undefined) {
      break;
    }
    pairs.push([Number(found["code"]), found["label"]]);
  }
  return pairs;
}

/** The (code, label) pairs of the `exit_code` nodes of a command's block in a usage spec. */
function pairsOfSpec(spec: string, name: string): readonly (readonly [number, string])[] {
  const lines = spec.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`cmd ${name} `));
  const pairs: (readonly [number, string])[] = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith("    ")) {
      break;
    }
    const found = NODE_LINE.exec(line)?.groups;
    if (found?.["code"] !== undefined && found["label"] !== undefined) {
      pairs.push([Number(found["code"]), found["label"]]);
    }
  }
  return pairs;
}

describe("a command's --help Exit codes block", () => {
  test("is as it was: the codes with their labels, aligned", async () => {
    const program = defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 64, defect: 70 },
      exitLabels: { 0: "the site was built", 3: "a link is broken" },
      commands: [coded("build", { BrokenLink: 3 })],
    });
    const result = await call(program, { argv: ["build", "--help"] });
    expect(result.code).toBe(0);
    expect(textOf(result.out)).toContain(
      "Exit codes:\n  0  the site was built\n  3  a link is broken",
    );
  });
});

describe("a command's exit_code nodes and its --help block", () => {
  const commands = [
    coded("build", { Broken: 3 }),
    coded("check", { Missing: 5, Absent: 5 }, [4]),
    coded("review", {}, [13, 4]),
    coded("stop", { Interrupted: 130, Broken: 3 }, [13]),
    coded("plain", {}),
  ];
  const program: Program<never> = defineProgram({
    name: "site",
    version: "1.0.0",
    exits: { refused: 64, defect: 70 },
    exitLabels: {
      0: "built",
      3: "a link is broken",
      4: "gate failure",
      5: "no such page",
      13: "awaiting review",
      130: "interrupted",
    },
    commands,
  });

  test.each(commands.map((command) => command.name))("agree, in order, for %s", async (name) => {
    const help = await call(program, { argv: [name, "--help"] });
    const spec = await call(program, { argv: ["--usage-spec"] });
    const fromHelp = pairsOfHelp(textOf(help.out));
    expect(fromHelp.length).toBeGreaterThan(0);
    expect(pairsOfSpec(textOf(spec.out), name)).toStrictEqual(fromHelp);
  });
});
