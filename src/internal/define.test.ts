import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";
import { defineCommand, defineGroup, defineProgram, fullName, reject, strip } from "../index.ts";
import type { Command, Group, Inputs, ProgramExits } from "../index.ts";

const Flags = Schema.Struct({ to: Schema.String });

// A command as the library holds one: its run, which a definition never calls, answers nothing.
const command: Command = {
  name: "rename",
  summary: "Rename",
  input: {},
  exits: {},
  run: () => {
    throw new Error("never run by a definition");
  },
  render: () => "",
};

describe("definitions are the values they are given", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("defineCommand answers its argument", () => {
    expect(defineCommand(command)).toBe(command);
  });

  test("defineProgram answers its argument", () => {
    const p = {
      name: "tool",
      version: "1.0.0",
      exits: { refused: 64, defect: 99 },
      exitLabels: { 0: "done" },
      commands: [],
    };
    expect(defineProgram(p)).toBe(p);
  });

  test("reject and strip pair the contract with its policy", () => {
    const rejected = reject(Flags);
    expect(rejected).toStrictEqual({ contract: Flags, undeclared: "reject" });
    expect(rejected.contract).toBe(Flags);
    const stripped = strip(Flags);
    expect(stripped).toStrictEqual({ contract: Flags, undeclared: "strip" });
    expect(stripped.contract).toBe(Flags);
  });

  test("records no output and no timer, and throws nothing", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {
      /* empty */
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {
      /* empty */
    });
    const write = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    expect(() => {
      defineCommand(command);
      defineProgram({
        name: "tool",
        version: "1.0.0",
        exits: { refused: 64, defect: 99 },
        exitLabels: { 0: "done" },
        commands: [],
      });
      reject(Flags);
      strip(Flags);
    }).not.toThrow();
    expect(vi.getTimerCount()).toBe(0);
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });
});

describe("the gains' declarations", () => {
  const leaf = defineCommand({
    name: "leaf",
    summary: "A leaf",
    input: {},
    exits: {},
    run: () => Effect.void,
  });
  const top = defineCommand({
    name: "top",
    summary: "A top command",
    input: {},
    exits: {},
    run: () => Effect.void,
  });

  test("a nested group's commands carry their chain of groups, outermost last", () => {
    const program = defineProgram({
      name: "tool",
      version: "1.0.0",
      exits: { refused: 64, defect: 70 },
      exitLabels: { 0: "done" },
      commands: [
        top,
        defineGroup({
          name: "outer",
          summary: "Outer",
          commands: [top, defineGroup({ name: "inner", summary: "Inner", commands: [leaf] })],
        }),
      ],
    });
    expect(program.commands.map(fullName)).toStrictEqual([
      ["top"],
      ["outer", "top"],
      ["outer", "inner", "leaf"],
    ]);
    expect(program.commands[2]?.group).toStrictEqual({
      name: "inner",
      summary: "Inner",
      parent: { name: "outer", summary: "Outer" },
    });
    expect(program.commands[0]?.group).toBeUndefined();
  });

  test("a stdin source keeps a text document and a required flag value only when declared", () => {
    const Doc = Schema.String;
    expect(reject(Doc, { text: true })).toStrictEqual({
      contract: Doc,
      undeclared: "reject",
      text: true,
    });
    expect(reject(Doc, { flag: "verdicts", required: true, valueRequired: true })).toStrictEqual({
      contract: Doc,
      undeclared: "reject",
      flag: "verdicts",
      required: true,
      valueRequired: true,
    });
    expect(strip(Doc, { flag: "brief" })).toStrictEqual({
      contract: Doc,
      undeclared: "strip",
      flag: "brief",
      required: false,
    });
    // A value is required of a flag only: without a flag there is none to require it of.
    expect(reject(Doc, { valueRequired: true })).toStrictEqual({
      contract: Doc,
      undeclared: "reject",
    });
  });

  test("a program keeps its usage flag and its options as given", () => {
    const options = reject(Schema.Struct({ verbose: Schema.optionalKey(Schema.Boolean) }));
    const program = defineProgram({
      name: "tool",
      version: "1.0.0",
      exits: { refused: 64, defect: 70 },
      exitLabels: { 0: "done" },
      commands: [defineGroup({ name: "g", summary: "G", commands: [leaf] })],
      usage: { flag: "usage", format: "usage-format", jsonSchema: "program" },
      options,
    });
    expect(program.usage).toStrictEqual({
      flag: "usage",
      format: "usage-format",
      jsonSchema: "program",
    });
    expect(program.options).toBe(options);
  });
});

// The codes a program labels, by its types. The `expectTypeOf` assertions are judged by the type
// check, not by the run: a type that does not extend the parameter of `defineProgram` or
// `defineCommand` is a call that does not compile.

class BrokenLink extends Data.TaggedError("BrokenLink")<{ readonly path: string }> {}

/** Fails with `BrokenLink`, answered with 3. */
const build = defineCommand({
  name: "build",
  summary: "Build the site",
  input: {},
  exits: { BrokenLink: 3 },
  run: () => Effect.fail(new BrokenLink({ path: "index.md" })),
});

/** Answers 4 when its argument is stale, fails with `BrokenLink` answered with 3. */
const check = defineCommand({
  name: "check",
  summary: "Check the links",
  input: { args: reject(Schema.Tuple([Schema.String])) },
  output: strip(Schema.String),
  exits: { BrokenLink: 3 },
  verdicts: { 4: (value) => value === "stale" },
  run: ({ input }) =>
    input.args[0] === "broken"
      ? Effect.fail(new BrokenLink({ path: "index.md" }))
      : Effect.succeed(input.args[0]),
});

const site = defineGroup({ name: "site", summary: "The site", commands: [build] });

/** A program of `C`, without its labels. */
interface Shape<C> {
  readonly name: string;
  readonly version: string;
  readonly exits: ProgramExits;
  readonly commands: C;
}

/** What a program says of its labels. */
interface Labelled<L> {
  readonly exitLabels: L;
}

type Built = Shape<readonly [typeof build]>;
type Declared = Parameters<typeof defineProgram<readonly [typeof build]>>[0];
type Grouped = Shape<readonly [typeof site]>;
type GroupDeclared = Parameters<typeof defineProgram<readonly [typeof site]>>[0];

describe("the codes a definition carries", () => {
  test("a command's, its exits' and its verdicts', and a group's, its commands'", () => {
    expectTypeOf(build).toEqualTypeOf<Command<never, unknown, 3>>();
    expectTypeOf(check).toEqualTypeOf<Command<never, unknown, 3 | 4>>();
    expectTypeOf(site).toEqualTypeOf<Group<never, unknown, 3>>();
    const all = defineGroup({ name: "all", summary: "All", commands: [site, check] });
    expectTypeOf(all).toEqualTypeOf<Group<never, unknown, 3 | 4>>();
    expect(all.commands).toStrictEqual([site, check]);
  });
});

describe("the labels a program declares", () => {
  test("are asked for 0 and every code its commands declare", () => {
    expectTypeOf<Built>().not.toExtend<Declared>();
    expectTypeOf<Built & Labelled<{ readonly 3: string }>>().not.toExtend<Declared>();
    expectTypeOf<Built & Labelled<{ readonly 0: string }>>().not.toExtend<Declared>();
    expectTypeOf<
      Built & Labelled<{ readonly 0: string; readonly 3: string }>
    >().toExtend<Declared>();
    // A code no command declares may be labelled too.
    expectTypeOf<
      Built & Labelled<{ readonly 0: string; readonly 3: string; readonly 9: string }>
    >().toExtend<Declared>();
    const labels = { 0: "the site was built", 3: "a link is broken" };
    const program = defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 2, defect: 70 },
      exitLabels: labels,
      commands: [build],
    });
    expect(program.exitLabels).toBe(labels);
  });

  test("are asked for the codes of a group's commands", () => {
    expectTypeOf<Grouped & Labelled<{ readonly 0: string }>>().not.toExtend<GroupDeclared>();
    expectTypeOf<
      Grouped & Labelled<{ readonly 0: string; readonly 3: string }>
    >().toExtend<GroupDeclared>();
    const program = defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 2, defect: 70 },
      exitLabels: { 0: "the site was built", 3: "a link is broken" },
      commands: [site],
    });
    expect(program.commands.map(fullName)).toStrictEqual([["site", "build"]]);
  });
});

/** A definition that fails with `BrokenLink`, whose `exits` is `X`. */
interface Definition<X> {
  readonly name: string;
  readonly summary: string;
  readonly input: Inputs;
  readonly exits: X;
  readonly run: () => Effect.Effect<undefined, BrokenLink>;
}

type Defined<X extends Readonly<Record<string, number>>> = Parameters<
  typeof defineCommand<Inputs, undefined, BrokenLink, undefined, never, X>
>[0];
type Exact = Readonly<Record<"BrokenLink", 3>>;
type Stray = Readonly<Record<"BrokenLink", 3> & Record<"Stale", 5>>;
type Missing = Readonly<Partial<Record<"BrokenLink", 3>>>;

describe("a command's exits", () => {
  test("asks for every error its run fails with, and no other", () => {
    expectTypeOf<Definition<Exact>>().toExtend<Defined<Exact>>();
    expectTypeOf<Definition<Stray>>().not.toExtend<Defined<Stray>>();
    expectTypeOf<Definition<Missing>>().not.toExtend<Defined<Missing>>();
    expect(build.exits).toStrictEqual({ BrokenLink: 3 });
  });
});
