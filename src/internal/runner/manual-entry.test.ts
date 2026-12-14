// The manual entry of a command and of a group, against a small made-up program: the usage spec
// writes it as `help_md` (a command's followed by the tail its `long_help` carries), and nothing
// else changes, neither the rest of the spec nor what the terminal prints.
import { Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";
import { defineCommand, defineGroup, defineProgram, reject, usageSpec } from "../../index.ts";
import type { Command, Program, ProgramUsage } from "../../index.ts";
import { call } from "./testing/memory-io.ts";

type Topics = readonly { readonly name: string; readonly text: string }[];

const LABELS = { 0: "success" };
const LINKS: Topics = [{ name: "links", text: "Every link is followed." }];

const COMMAND_MANUAL = "Writes every page of the site.";
const GROUP_MANUAL = "The site commands.";

interface BuildOptions {
  readonly manual?: string;
  readonly topics?: Topics;
}

interface GroupOptions {
  readonly manual?: string;
  readonly help?: string;
}

function build(options: BuildOptions): Command {
  return defineCommand({
    name: "build",
    summary: "Build the site",
    help: "Builds every page.",
    ...(options.manual === undefined ? {} : { manual: options.manual }),
    ...(options.topics === undefined ? {} : { topics: options.topics }),
    input: { flags: reject(Schema.Struct({ fast: Schema.optionalKey(Schema.Boolean) })) },
    exits: {},
    run: () => Effect.void,
  });
}

/** The program `site`: its command `build`, under the group `site` when `group` is given. */
function siteOf(options: {
  readonly command?: BuildOptions;
  readonly group?: GroupOptions;
  readonly exitLabels?: Readonly<Record<number, string>> | undefined;
  readonly usage?: ProgramUsage;
}): Program<never> {
  const command = build(options.command ?? {});
  const commands =
    options.group === undefined
      ? [command]
      : [
          defineGroup({
            name: "site",
            summary: "Work with the site",
            ...options.group,
            commands: [command],
          }),
        ];
  return defineProgram({
    name: "site",
    version: "1.0.0",
    helpCommand: true,
    exits: { refused: 64, defect: 70 },
    ...(options.exitLabels === undefined ? {} : { exitLabels: options.exitLabels }),
    ...(options.usage === undefined ? {} : { usage: options.usage }),
    commands,
  });
}

/** The one header line of the spec that opens `cmd <name>`, without its indent. */
function header(spec: string, name: string): string | undefined {
  return spec
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith(`cmd ${name} `));
}

describe("a command's manual entry in the usage spec", () => {
  test("is written as help_md after long_help", async () => {
    const program = siteOf({ command: { manual: COMMAND_MANUAL } });
    const result = await call(program, { argv: ["--usage-spec"] });
    expect(result.code).toBe(0);
    expect(result.err).toStrictEqual([]);
    expect(header(usageSpec(program), "build")).toBe(
      'cmd build help="Build the site" long_help="Builds every page." help_md="Writes every page of the site." {',
    );
  });

  test.each([
    {
      what: "the Exit codes list and the topics",
      exitLabels: LABELS,
      topics: LINKS,
      tail: "\\n\\nExit codes:\\n\\n- `0` success\\n\\n### links\\n\\nEvery link is followed.",
    },
    {
      what: "the Exit codes list alone",
      exitLabels: LABELS,
      topics: [],
      tail: "\\n\\nExit codes:\\n\\n- `0` success",
    },
    {
      what: "the topics alone",
      exitLabels: undefined,
      topics: LINKS,
      tail: String.raw`\n\n### links\n\nEvery link is followed.`,
    },
  ])("is followed by $what, as long_help writes them", ({ exitLabels, topics, tail }) => {
    const program = siteOf({ command: { manual: "Writes the site.", topics }, exitLabels });
    expect(header(usageSpec(program), "build")).toBe(
      `cmd build help="Build the site" long_help="Builds every page.${tail}" help_md="Writes the site.${tail}" {`,
    );
  });
});

describe("a group's manual entry in the usage spec", () => {
  test("is written as help_md after long_help, before subcommand_required", () => {
    const program = siteOf({ group: { manual: GROUP_MANUAL, help: "All about it." } });
    expect(header(usageSpec(program), "site")).toBe(
      'cmd site help="Work with the site" long_help="All about it." help_md="The site commands." subcommand_required=#true {',
    );
  });

  test("is written after help when the group has no help", () => {
    const program = siteOf({ group: { manual: GROUP_MANUAL } });
    expect(header(usageSpec(program), "site")).toBe(
      'cmd site help="Work with the site" help_md="The site commands." subcommand_required=#true {',
    );
  });

  test("ends the header of a plain group", () => {
    const program = siteOf({
      group: { manual: GROUP_MANUAL },
      usage: { flag: "usage", groups: "plain" },
    });
    expect(header(usageSpec(program), "site")).toBe(
      'cmd site help="Work with the site" help_md="The site commands." {',
    );
  });
});

/** The same program, with and without manual entries. */
function documented(manuals: boolean): Program<never> {
  return siteOf({
    command: { topics: LINKS, ...(manuals ? { manual: COMMAND_MANUAL } : {}) },
    group: { help: "All about it.", ...(manuals ? { manual: GROUP_MANUAL } : {}) },
    exitLabels: LABELS,
  });
}

describe("what a manual entry leaves unchanged", () => {
  test("the rest of the usage spec, help and long_help among it", () => {
    const without = usageSpec(documented(false));
    const spec = usageSpec(documented(true));
    expect(without).not.toContain("help_md");
    expect(spec.match(/ help_md="/gu)).toHaveLength(2);
    expect(spec.replaceAll(/ help_md="(?:[^"\\]|\\.)*"/gu, "")).toBe(without);
  });

  test.each([
    { argv: ["site", "build", "--help"] },
    { argv: ["site", "build", "-h"] },
    { argv: ["help", "site", "build"] },
    { argv: ["help", "site", "build", "links"] },
    { argv: ["site", "--help"] },
    { argv: ["site"] },
  ])("what the terminal prints: $argv", async ({ argv }) => {
    const without = await call(documented(false), { argv });
    const result = await call(documented(true), { argv });
    expect(result.code).toBe(without.code);
    expect(result.out).toStrictEqual(without.out);
    expect(result.err).toStrictEqual(without.err);
    const printed = [...result.out, ...result.err].join("");
    expect(printed).not.toBe("");
    expect(printed).not.toContain(COMMAND_MANUAL);
    expect(printed).not.toContain(GROUP_MANUAL);
  });
});
