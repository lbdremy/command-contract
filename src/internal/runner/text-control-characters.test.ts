// The control characters are removed from every text the runner writes, whichever place of the
// program the text comes from.
import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import { afterEach, describe, expect, test, vi } from "vitest";
import { defineCommand, defineProgram, PreflightRefused, reject, strip } from "../../index.ts";
import type { Program } from "../../index.ts";
import { hostileProgram } from "./testing/hostile-program.ts";
import { call } from "./testing/memory-io.ts";
import type { Call, MemoryIoOptions } from "./testing/memory-io.ts";

const HOSTILE = "a\u001B[2Kb\u009Bc\u202Ed\u007Fe\u001B[31mf";
const CLEAN = "a[2Kbcde[31mf";

/** The spec's definition, written out, both ends included. */
const DEFINITION = [
  [0x00, 0x08],
  [0x0b, 0x1f],
  [0x7f, 0x9f],
  [0x06_1c, 0x06_1c],
  [0x20_0e, 0x20_0f],
  [0x20_2a, 0x20_2e],
  [0x20_66, 0x20_69],
] as const;

const DEFINED = DEFINITION.flatMap(([first, last]) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index),
);

/** U+0000 to U+FFFF without the surrogates. */
const CODE_UNITS = Array.from({ length: 0x1_00_00 }, (_, code) => code).filter(
  (code) => code < 0xd8_00 || code > 0xdf_ff,
);

const controlsIn = (text: string): readonly number[] =>
  DEFINED.filter((code) => text.includes(String.fromCodePoint(code)));

/** A place a text of the program comes from, and the call that writes it. What `notes` returns is
 *  not among them: its colours are the program's own, and `colours.test.ts` holds them. */
interface Place {
  readonly place: string;
  readonly argv: (text: string) => readonly string[];
  /** What the program declares beside the hostile one's own. */
  readonly extra?: (text: string) => Partial<Program<never>>;
  readonly env?: (text: string) => MemoryIoOptions["env"];
  readonly code: number;
}

const named = (place: string, code: number, ...argv: readonly string[]): Place => ({
  place,
  argv: () => argv,
  code,
});

const Port = Schema.Struct({ TOOL_PORT: Schema.Literal("80") });

const places: readonly Place[] = [
  named("a render", 0, "rendered"),
  named("progress", 0, "progressing"),
  named("say", 0, "saying"),
  named("an error's sentence", 3, "sentence"),
  named("an error's sentences, one on each stream", 3, "sentences"),
  named("an error without a sentence", 3, "untold"),
  named("a death", 70, "dying"),
  named("a render that throws", 70, "throwing"),
  named("a check's refusal", 2, "refusing"),
  named("a retired option", 2, "described", "--old"),
  named("a retired word", 2, "group", "gone"),
  named("a command's help", 0, "described", "--help"),
  named("a command's help under --json", 0, "described", "--help", "--json"),
  named("a group's help", 0, "group", "--help"),
  named("a group called alone", 2, "group"),
  named("the root's help", 0, "--help"),
  named("a topic", 0, "help", "described", "doors"),
  named("the version", 0, "--version"),
  named("the usage spec", 0, "--usage-spec"),
  { place: "an unknown word", argv: (text) => [text], code: 2 },
  { place: "an unknown option", argv: (text) => ["rendered", `--${text}`], code: 2 },
  { place: "a word too many", argv: (text) => ["rendered", text], code: 2 },
  { place: "a file that is not there", argv: (text) => ["reading", `--from=${text}`], code: 2 },
  {
    place: "the guard",
    argv: () => ["rendered"],
    extra: (text) => ({ guard: () => ({ text, exit: 5 }) }),
    code: 5,
  },
  {
    place: "the preflight",
    argv: () => ["rendered"],
    extra: (text) => ({
      preflight: () =>
        Effect.fail(new PreflightRefused({ source: "env", path: [], expected: "", text, exit: 6 })),
    }),
    code: 6,
  },
  {
    place: "the notice",
    argv: () => ["rendered"],
    extra: (text) => ({ notice: () => text }),
    code: 0,
  },
  {
    place: "the refusal of a variable",
    argv: () => ["rendered"],
    extra: (text) => ({
      env: {
        source: strip(Port),
        variables: {},
        refusal: () => ({ text, exit: 7, expected: "" }),
      },
    }),
    env: (text) => ({ TOOL_PORT: text }),
    code: 7,
  },
  {
    place: "a program the runner stops",
    argv: () => ["rendered"],
    extra: (text) => ({ versionAlias: text }),
    code: 70,
  },
];

const callPlace = async (place: Place, text: string): Promise<Call> => {
  const program = { ...hostileProgram(text), ...place.extra?.(text) };
  const result = await call(program, {
    argv: place.argv(text),
    env: place.env?.(text) ?? {},
    color: true,
  });
  return result;
};

const STREAMS = [
  { on: "a stdout that takes colours", facts: { isTerminal: true, color: true } },
  { on: "a stdout that is no terminal", facts: { isTerminal: false, color: false } },
];

describe("a text of the program", () => {
  test.each(STREAMS)("an answer is written without the characters on $on", async ({ facts }) => {
    const result = await call(hostileProgram(HOSTILE), { argv: ["rendered"], outStream: facts });
    expect(result.out.join("")).toBe(`${CLEAN}\n`);
    expect(result.err.join("")).toBe("");
    expect(result.code).toBe(0);
  });

  test("say writes every code unit but the set", async () => {
    const text = CODE_UNITS.map((code) => String.fromCodePoint(code)).join("");
    const result = await call(hostileProgram(text), { argv: ["saying"] });
    const written = new Set(result.out.join(""));
    const missing = CODE_UNITS.filter((code) => !written.has(String.fromCodePoint(code)));
    expect(missing).toStrictEqual(DEFINED);
  });

  test.each(places)(
    "$place writes no control character on streams that take colours",
    async (place) => {
      const result = await callPlace(place, HOSTILE);
      const clean = await callPlace(place, CLEAN);
      const written = result.out.join("") + result.err.join("");
      expect(written).toContain("[2K");
      expect(controlsIn(written)).toStrictEqual([]);
      expect(result.code).toBe(place.code);
      expect(clean.code).toBe(place.code);
    },
  );

  test("only the control character of a sequence is removed, a carriage return among them", async () => {
    const result = await call(hostileProgram("one\r\n\u001B[31mtwo"), { argv: ["saying"] });
    expect(result.out.join("")).toBe("one\n[31mtwo\n");
  });
});

describe("a help that holds a colour sequence", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test.each(["NO_COLOR", "FORCE_COLOR"])("keeps the rest of it with %s set", async (variable) => {
    vi.stubEnv(variable, "1");
    const result = await call(hostileProgram("x\u001B[31my"), { argv: ["described", "--help"] });
    expect(result.out.join("")).toContain("x[31my");
  });
});

/** The command of 0.1.0's README, as it was written there. */
const Name = Schema.String.annotate({ identifier: "name", description: "Who to greet" });

class Unknown extends Data.TaggedError("Unknown")<{ readonly name: string }> {}

const greet = defineCommand({
  name: "greet",
  summary: "greet someone by name",
  input: {
    args: reject(Schema.Tuple([Name])),
    flags: reject(Schema.Struct({ loud: Schema.optional(Schema.Boolean) })),
  },
  output: strip(Schema.Struct({ greeting: Schema.String })),
  exits: { Unknown: 3 },
  run: ({ input }) => {
    const [name] = input.args;
    if (name === "nobody") {
      return Effect.fail(new Unknown({ name }));
    }
    const greeting = `Hello, ${name}`;
    return Effect.succeed({
      greeting: input.flags.loud === true ? greeting.toUpperCase() : greeting,
    });
  },
  texts: { Unknown: ({ name }) => `no one called ${name} here` },
  render: ({ greeting }) => greeting,
});

const coloured = defineCommand({
  name: "coloured",
  summary: "colours its answer where the stream takes colours",
  input: {},
  output: strip(Schema.Struct({ said: Schema.String })),
  exits: {},
  run: () => Effect.succeed({ said: "done" }),
  render: ({ said }, terminal) => (terminal.color ? `\u001B[32m${said}\u001B[0m` : said),
});

describe("a command written for 0.1.0", () => {
  const program = defineProgram({
    name: "hello",
    version: "1.0.0",
    exits: { refused: 2, defect: 70 },
    exitLabels: { 0: "greeted", 3: "no one by that name" },
    commands: [greet, coloured],
  });

  test("greet is protected with nothing changed", async () => {
    const result = await call(program, { argv: ["greet", "\u001B[2KAda"] });
    expect(result.out.join("")).toBe("Hello, [2KAda\n");
  });

  test("a render that reads terminal.color answers as before off a terminal", async () => {
    const result = await call(program, { argv: ["coloured"] });
    expect(result.out.join("")).toBe("done\n");
  });
});
