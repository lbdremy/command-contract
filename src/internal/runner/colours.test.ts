// `render` and `notes` receive a cleaned answer and may write colours around it; every other hook
// receives the exact value, and every other text is cleaned whole.
import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import { describe, expect, test, vi } from "vitest";
import { document, reject, strip } from "../../index.ts";
import type { Command, Terminal } from "../../index.ts";
import { call } from "./testing/memory-io.ts";
import type { MemoryIoOptions } from "./testing/memory-io.ts";
import { programOf } from "./testing/todos.ts";

const COLOURED = "\u001B[31mblocking\u001B[39m: no tests";
const PLAIN = "blocking: no tests";

const TAKES = { isTerminal: true, color: true };
const PIPE = { isTerminal: false, color: false };
const UNCOLOURED = { isTerminal: true, color: false };

/** A call of `show` on streams that take colours. */
const IN_COLOUR: MemoryIoOptions = { argv: ["show"], outStream: TAKES, errStream: TAKES };

type Hook = (value: unknown, terminal: Terminal) => string;
type Holds = (value: unknown) => boolean;

class Lost extends Data.TaggedError("Lost")<{ readonly id: string }> {}

const Said = Schema.Struct({ said: Schema.String });
const readSaid = Schema.decodeUnknownSync(Said);
const said = (value: unknown): string => readSaid(value).said;

const red = (text: string): string => `\u001B[31m${text}\u001B[39m`;

/** The command of every test, but for what the test gives it instead. It declares no output. */
const BARE: Command = {
  name: "show",
  summary: "shows an answer",
  input: {},
  exits: {},
  run: () => Effect.succeed({ said: "x" }),
};
const SHOW: Command = { ...BARE, output: strip(Said) };

describe("the answer render and notes receive", () => {
  test("is cleaned at depth and in keys, and they keep their colours", async () => {
    const render = vi.fn<Hook>(() => red("out"));
    const notes = vi.fn<Hook>(() => red("err"));
    const Deep = Schema.Struct({
      rows: Schema.Array(Schema.Struct({ text: Schema.String, at: Schema.Number })),
      byName: Schema.Record(Schema.String, Schema.String),
    });
    const answer = { rows: [{ text: "a\u009Bb", at: 1 }], byName: { "k\u009By": "v" } };
    const deep: Command = { ...BARE, output: strip(Deep), run: () => Effect.succeed(answer) };
    const result = await call(programOf([{ ...deep, render, notes }]), IN_COLOUR);
    const cleaned = { rows: [{ text: "ab", at: 1 }], byName: { ky: "v" } };
    expect(render.mock.calls[0]?.[0]).toStrictEqual(cleaned);
    expect(notes.mock.calls[0]?.[0]).toStrictEqual(cleaned);
    expect(result.out.join("")).toBe(`${red("out")}\n`);
    expect(result.err.join("")).toBe(`${red("err")}\n`);
    expect(result.code).toBe(0);
  });
});

/** A hook that picks the code 4 from the value it receives, when `holds` does. */
const picking: readonly {
  readonly hook: string;
  readonly parts: (holds: Holds) => Pick<Command, "verdicts" | "handsOver" | "prompts">;
}[] = [
  { hook: "a verdict", parts: (holds) => ({ verdicts: { 4: holds } }) },
  {
    hook: "handsOver",
    parts: (holds) => ({ prompts: () => true, handsOver: (value) => (holds(value) ? 4 : 0) }),
  },
];

describe("every other hook receives the exact value", () => {
  const input = { args: reject(Schema.Tuple([Schema.String])) };
  const argv = ["show", "a\u009Bb"];

  test.each(picking)("run and $hook", async ({ parts }) => {
    const ran = vi.fn<(name: string) => void>();
    const holds = vi.fn<Holds>((value) => said(value).includes("\u009B"));
    const command: Command = {
      ...SHOW,
      input,
      run: (context) => {
        const name = String(context.input["args"]);
        ran(name);
        return Effect.succeed({ said: name });
      },
      render: said,
      ...parts(holds),
    };
    const result = await call(programOf([command]), { argv });
    expect(ran.mock.calls).toStrictEqual([["a\u009Bb"]]);
    expect(holds.mock.calls).toStrictEqual([[{ said: "a\u009Bb" }]]);
    expect(result.out.join("")).toBe("ab\n");
    expect(result.code).toBe(4);
  });

  test("an error's sentence, which is written without colours", async () => {
    const sentence = vi.fn<(error: { readonly id: string }) => string>((lost) => red(lost.id));
    const command: Command = {
      ...SHOW,
      input,
      exits: { Lost: 3 },
      run: (context) => Effect.fail(new Lost({ id: String(context.input["args"]) })),
      texts: { Lost: sentence },
    };
    const result = await call(programOf([command]), { ...IN_COLOUR, argv });
    expect(sentence.mock.calls[0]?.[0].id).toBe("a\u009Bb");
    expect(result.err.join("")).toBe("[31mab[39m\n");
    expect(result.code).toBe(3);
  });
});

describe("the colours of render and notes", () => {
  test.each([COLOURED, "\u001B[1;38:5:9mx\u001B[m"])(
    "stay on streams that take colours: %j",
    async (text) => {
      const command: Command = { ...SHOW, render: () => text, notes: () => text };
      const result = await call(programOf([command]), IN_COLOUR);
      expect(result.out.join("")).toBe(`${text}\n`);
      expect(result.err.join("")).toBe(`${text}\n`);
    },
  );

  test.each([
    { on: "streams that are no terminal", facts: PIPE },
    { on: "terminals without colours", facts: UNCOLOURED },
  ])("leave no residue on $on", async ({ facts }) => {
    const command: Command = { ...SHOW, render: () => COLOURED, notes: () => COLOURED };
    const streams = { outStream: facts, errStream: facts };
    const result = await call(programOf([command]), { argv: ["show"], ...streams });
    expect(result.out.join("")).toBe(`${PLAIN}\n`);
    expect(result.err.join("")).toBe(`${PLAIN}\n`);
  });

  test.each([
    { stdout: TAKES, stderr: PIPE, onOut: COLOURED, onErr: PLAIN },
    { stdout: PIPE, stderr: TAKES, onOut: PLAIN, onErr: COLOURED },
  ])("are decided by each stream: $stdout, $stderr", async ({ stdout, stderr, onOut, onErr }) => {
    const render = vi.fn<Hook>(() => COLOURED);
    const notes = vi.fn<Hook>(() => COLOURED);
    const streams = { outStream: stdout, errStream: stderr };
    const command: Command = { ...SHOW, render, notes };
    const result = await call(programOf([command]), { argv: ["show"], ...streams });
    expect(result.out.join("")).toBe(`${onOut}\n`);
    expect(result.err.join("")).toBe(`${onErr}\n`);
    expect(render.mock.calls[0]?.[1].color).toBe(stdout.color);
    expect(notes.mock.calls[0]?.[1].color).toBe(stderr.color);
  });
});

describe("a command with little to say", () => {
  test("keeps its colours when it answers nothing", async () => {
    const done = "\u001B[32mdone\u001B[39m";
    const command: Command = { ...BARE, run: () => Effect.void, render: () => done };
    const result = await call(programOf([command]), IN_COLOUR);
    expect(result.out.join("")).toBe(`${done}\n`);
  });

  test("writes nothing for an empty text, and a line for a colour alone", async () => {
    const silent: Command = { ...SHOW, render: () => "", notes: () => "" };
    const colour: Command = { ...SHOW, render: () => "\u001B[0m" };
    const nothing = await call(programOf([silent]), { argv: ["show"] });
    const written = await call(programOf([colour]), { argv: ["show"] });
    expect([nothing.out, nothing.err]).toStrictEqual([[], []]);
    expect(written.out.join("")).toBe("\n");
  });
});

describe("under --json", () => {
  const argv = ["show", "--json"];

  test("no note line holds a colour, and stdout is the encoded answer", async () => {
    const command: Command = {
      ...SHOW,
      run: ({ progress, say }) =>
        progress(COLOURED).pipe(Effect.andThen(say(COLOURED)), Effect.as({ said: "x" })),
      render: () => COLOURED,
      notes: () => `${COLOURED}\n\u001B[2Kmore`,
    };
    const result = await call(programOf([command]), { ...IN_COLOUR, argv });
    const lines = result.err.join("").trimEnd().split("\n");
    expect(lines.map((line): unknown => JSON.parse(line))).toStrictEqual(
      [PLAIN, PLAIN, PLAIN, "\u001B[2Kmore"].map((text) => ({ kind: "note", text })),
    );
    expect(result.out.join("")).toBe('{\n  "said": "x"\n}\n');
  });

  test("a note that holds colours alone writes nothing", async () => {
    const command: Command = { ...SHOW, notes: () => "\u001B[31m\u001B[39m" };
    const result = await call(programOf([command]), { ...IN_COLOUR, argv });
    expect(result.err).toStrictEqual([]);
  });
});

describe("what passes from a render", () => {
  test("a value neither adds a colour nor ends one", async () => {
    const command: Command = {
      ...SHOW,
      run: () => Effect.succeed({ said: "\u001B[39m\u001B[32mall good" }),
      render: (value: unknown) => red(said(value)),
    };
    const result = await call(programOf([command]), IN_COLOUR);
    expect(result.out.join("")).toBe("\u001B[31m[39m[32mall good\u001B[39m\n");
  });

  test.each([
    {
      text: "a\u001B[2Kb\u001B[3Ac\u009B31md\u001B]52;c;eA==\u0007e\u001B\u009B[31mf",
      left: "a[2Kb[3Ac31md]52;c;eA==e[31mf",
    },
    { text: "\u001B\u001B[31m[32mx", left: "\u001B[31m[32mx" },
    { text: "x\u001B[31", left: "x[31" },
  ])("nothing but a style sequence: $left", async ({ text, left }) => {
    const command: Command = { ...SHOW, render: () => text, notes: () => text };
    const result = await call(programOf([command]), IN_COLOUR);
    expect(result.out.join("")).toBe(`${left}\n`);
    expect(result.err.join("")).toBe(`${left}\n`);
  });
});

const DIRTY = "\u001B[32mgood\u009B";

/** A string that holds U+009B: its cleaned form does not decode. */
const Marked = Schema.String.check(Schema.makeFilter((text) => text.includes("\u009B")));

/** The same, by a decode that throws. */
const Throwing = Schema.String.pipe(
  Schema.decodeTo(Schema.String, {
    decode: SchemaGetter.transform(Schema.decodeUnknownSync(Marked)),
    encode: SchemaGetter.String(),
  }),
);

const uncleanable: readonly {
  readonly what: string;
  readonly command: Command;
  readonly value: unknown;
}[] = [
  {
    what: "a contract that refuses it cleaned",
    command: { ...BARE, output: strip(Schema.Struct({ said: Marked })) },
    value: { said: DIRTY },
  },
  {
    what: "a contract that throws on it cleaned",
    command: { ...BARE, output: strip(Schema.Struct({ said: Throwing })) },
    value: { said: DIRTY },
  },
  {
    what: "two keys equal once cleaned",
    command: { ...BARE, output: strip(Schema.Record(Schema.String, Schema.String)) },
    value: { said: DIRTY, "sa\u009Bid": "other" },
  },
  {
    what: "bytes in its encoded form",
    command: {
      ...BARE,
      output: strip(Schema.Struct({ said: Schema.String, bytes: Schema.Unknown })),
    },
    value: { said: DIRTY, bytes: new Uint8Array([0x9b]) },
  },
  { what: "no output contract", command: BARE, value: { said: DIRTY } },
];

describe("an answer that cannot be cleaned", () => {
  test.each(uncleanable)("is shown exact, written plain: $what", async ({ command, value }) => {
    const render = vi.fn<Hook>((each) => red(said(each)));
    const notes = vi.fn<Hook>((each) => red(said(each)));
    const answering: Command = { ...command, run: () => Effect.succeed(value), render, notes };
    const result = await call(programOf([answering]), IN_COLOUR);
    expect(render.mock.calls).toStrictEqual([[value, { columns: 80, color: true }]]);
    expect(notes.mock.calls).toStrictEqual([[value, { columns: 80, color: true }]]);
    expect(result.out.join("")).toBe("good\n");
    expect(result.err.join("")).toBe("good\n");
    expect(result.code).toBe(0);
  });

  test("notes beside a document receive the exact value, and are written plain", async () => {
    const notes = vi.fn<Hook>((value) => `${red("wrote")} ${said(value)}`);
    const command: Command = {
      ...SHOW,
      run: () => Effect.succeed({ said: `${DIRTY}.txt` }),
      document: () => document("bytes"),
      notes,
    };
    const result = await call(programOf([command]), IN_COLOUR);
    expect(notes.mock.calls[0]?.[0]).toStrictEqual({ said: `${DIRTY}.txt` });
    expect(result.out.join("")).toBe("bytes");
    expect(result.err.join("")).toBe("wrote good.txt\n");
  });
});
