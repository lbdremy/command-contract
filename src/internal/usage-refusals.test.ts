// `usageSpec`, called from a script, refuses the texts that stop the runner, with the runner's own
// sentence: a spec is never written with an empty manual entry or a misdeclared topic.
import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { defineCommand, defineGroup, defineProgram, usageSpec } from "../index.ts";
import type { Command } from "../index.ts";
import { call } from "./runner/testing/memory-io.ts";

interface Texts {
  readonly manual?: string;
  readonly topics?: readonly { readonly name: string; readonly text: string }[];
}

const command = (name: string, texts: Texts = {}): Command =>
  defineCommand({
    name,
    summary: `Run ${name}`,
    ...texts,
    input: {},
    exits: {},
    run: () => Effect.void,
  });

const TOOL = {
  name: "tool",
  version: "1.0.0",
  exits: { refused: 64, defect: 70 },
  exitLabels: { 0: "ran" },
} as const;

const SITE = { name: "site", summary: "Work with the site" } as const;

const CASES = [
  {
    what: "a command's empty manual entry",
    commands: [command("ok"), command("bare", { manual: "" })],
    sentence: "bare declares a manual with no text",
  },
  {
    what: "a group's manual entry of white space only",
    commands: [defineGroup({ ...SITE, manual: " \n", commands: [command("build")] })],
    sentence: "site declares a manual with no text",
  },
  {
    what: "the empty manual entry of a command in a group",
    commands: [defineGroup({ ...SITE, commands: [command("build", { manual: "\t" })] })],
    sentence: "site build declares a manual with no text",
  },
  {
    what: "a topic with no text",
    commands: [command("tour", { topics: [{ name: "doors", text: "  \n" }] })],
    sentence: "tour declares the topic 'doors' with no text",
  },
  {
    what: "a topic whose name is not kebab-case",
    commands: [command("tour", { topics: [{ name: "Doors", text: "text" }] })],
    sentence: "tour declares the topic 'Doors', which is not kebab-case",
  },
  {
    what: "a topic declared twice",
    commands: [
      command("tour", {
        topics: [
          { name: "doors", text: "one" },
          { name: "doors", text: "two" },
        ],
      }),
    ],
    sentence: "tour declares the topic 'doors' twice",
  },
].map(({ what, commands, sentence }) => ({
  what,
  program: defineProgram({ ...TOOL, commands }),
  sentence,
}));

describe("usageSpec refuses the texts that stop the runner", () => {
  test.each(CASES)("$what", async ({ program, sentence }) => {
    expect(() => usageSpec(program)).toThrow(new Error(sentence));
    const stopped = await call(program, { argv: ["--usage-spec"] });
    expect(stopped.code).toBe(70);
    expect(stopped.err.join("")).toBe(`error: ${sentence}\n`);
  });

  test("and writes the spec of a program whose texts are declared", () => {
    const topics = [{ name: "doors", text: "Two doors." }];
    const spec = usageSpec(
      defineProgram({ ...TOOL, commands: [command("tour", { manual: "Shows it.", topics })] }),
    );
    expect(spec).toContain(String.raw`help_md="Shows it.\n\n### doors\n\nTwo doors."`);
  });
});
