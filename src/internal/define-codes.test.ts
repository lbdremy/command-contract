import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, expectTypeOf, test } from "vitest";
import { defineCommand, defineGroup, defineProgram, fullName, reject, strip } from "../index.ts";
import type { Command, Group, Inputs, ProgramExits } from "../index.ts";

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

  test("a command's written inline, which the place it stands in does not widen", () => {
    const inline = defineGroup({
      name: "site",
      summary: "The site",
      commands: [
        defineCommand({
          name: "build",
          summary: "Build the site",
          input: {},
          exits: { BrokenLink: 3 },
          run: () => Effect.fail(new BrokenLink({ path: "index.md" })),
        }),
      ],
    });
    expectTypeOf(inline).toEqualTypeOf<Group<never, unknown, 3>>();
    expect(inline.commands.map(({ name }) => name)).toStrictEqual(["build"]);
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
