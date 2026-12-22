// An empty manual entry, on a command, a group or a command in a group, stops the program before
// anything runs or is answered, with the program's `defect` code and a line naming the entry.
import { Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";
import { defineCommand, defineGroup, defineProgram, reject } from "../../index.ts";
import type { Command, Program } from "../../index.ts";
import { call } from "./testing/memory-io.ts";

/** The commands that record their runs: `ran` holds the names of those that ran. */
function recorder(): { readonly ran: string[]; readonly run: (name: string) => void } {
  const ran: string[] = [];
  return {
    ran,
    run: (name: string): void => {
      ran.push(name);
    },
  };
}

/** A command that reports its run to `run`, with its manual entry when given. */
function recording(name: string, run: (name: string) => void, manual?: string): Command {
  return defineCommand({
    name,
    summary: `Run ${name}`,
    help: `Runs ${name}.`,
    ...(manual === undefined ? {} : { manual }),
    input: { flags: reject(Schema.Struct({ fast: Schema.optionalKey(Schema.Boolean) })) },
    exits: {},
    run: () =>
      Effect.sync(() => {
        run(name);
      }),
  });
}

/** The program `site`: the command `ok` beside `bare`, which carries the manual entry. */
function pairOf(run: (name: string) => void, manual: string): Program<never> {
  return defineProgram({
    name: "site",
    version: "1.0.0",
    helpCommand: true,
    exits: { refused: 64, defect: 70 },
    exitLabels: { 0: "ran" },
    commands: [recording("ok", run), recording("bare", run, manual)],
  });
}

describe("a command's empty manual entry stops the program", () => {
  test.each([
    { what: "an empty text", manual: "" },
    { what: "a whitespace-only text", manual: " \t\n" },
  ])("refuses a command with $what as a defect, before any command runs", async ({ manual }) => {
    const { ran, run } = recorder();
    const result = await call(pairOf(run, manual), { argv: ["ok"] });
    expect(result.code).toBe(70);
    expect(result.out).toStrictEqual([]);
    expect(result.err.join("")).toBe("error: bare declares a manual with no text\n");
    expect(ran).toStrictEqual([]);
  });
});

describe("a group's or a nested command's empty manual entry stops the program", () => {
  test("refuses a group whose manual entry is only whitespace, naming it", async () => {
    const { ran, run } = recorder();
    const program = defineProgram({
      name: "site",
      version: "1.0.0",
      helpCommand: true,
      exits: { refused: 64, defect: 70 },
      exitLabels: { 0: "ran" },
      commands: [
        recording("ok", run),
        defineGroup({
          name: "site",
          summary: "Work with the site",
          manual: " \n",
          commands: [recording("build", run)],
        }),
      ],
    });
    const result = await call(program, { argv: ["ok"] });
    expect(result.code).toBe(70);
    expect(result.out).toStrictEqual([]);
    expect(result.err.join("")).toBe("error: site declares a manual with no text\n");
    expect(ran).toStrictEqual([]);
  });

  test("names a command in a group by its full name", async () => {
    const { ran, run } = recorder();
    const program = defineProgram({
      name: "site",
      version: "1.0.0",
      helpCommand: true,
      exits: { refused: 64, defect: 70 },
      exitLabels: { 0: "ran" },
      commands: [
        recording("ok", run),
        defineGroup({
          name: "site",
          summary: "Work with the site",
          commands: [recording("bare", run, "")],
        }),
      ],
    });
    const result = await call(program, { argv: ["ok"] });
    expect(result.code).toBe(70);
    expect(result.err.join("")).toBe("error: site bare declares a manual with no text\n");
    expect(ran).toStrictEqual([]);
  });
});

describe("a group inside another group with an empty manual entry stops the program", () => {
  test("names the inner group by its full path", async () => {
    const { ran, run } = recorder();
    const program = defineProgram({
      name: "site",
      version: "1.0.0",
      helpCommand: true,
      exits: { refused: 64, defect: 70 },
      exitLabels: { 0: "ran" },
      commands: [
        recording("ok", run),
        defineGroup({
          name: "site",
          summary: "Work with the site",
          commands: [
            defineGroup({
              name: "pages",
              summary: "Work with the pages",
              manual: " \t",
              commands: [recording("add", run)],
            }),
          ],
        }),
      ],
    });
    const result = await call(program, { argv: ["ok"] });
    expect(result.code).toBe(70);
    expect(result.err.join("")).toBe("error: site pages declares a manual with no text\n");
    expect(ran).toStrictEqual([]);
  });
});

describe("an empty manual entry and the usage spec or the boundary", () => {
  test.each(["--usage-spec", "--help"])(
    "refuses %s with the same line, before anything is answered",
    async (argv) => {
      const { run } = recorder();
      const result = await call(pairOf(run, ""), { argv: [argv] });
      expect(result.code).toBe(70);
      expect(result.out).toStrictEqual([]);
      expect(result.err.join("")).toBe("error: bare declares a manual with no text\n");
    },
  );

  test("does not stop a manual entry with text and surrounding whitespace", async () => {
    const { ran, run } = recorder();
    const result = await call(pairOf(run, "  Writes the site.\n"), { argv: ["ok"] });
    expect(result.code).toBe(0);
    expect(result.err.join("")).not.toContain("declares a manual with no text");
    expect(ran).toStrictEqual(["ok"]);
  });
});
