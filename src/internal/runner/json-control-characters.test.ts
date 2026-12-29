import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";
import {
  defineCommand,
  defineProgram,
  document,
  DocumentOutput,
  Refused,
  strip,
} from "../../index.ts";
import { call } from "./testing/memory-io.ts";
import type { Call } from "./testing/memory-io.ts";

const HOSTILE = "a\u001B[2Kb\u009Bc\u202Ed\u007Fe";
const ESCAPED = String.raw`a\u001b[2Kb\u009bc\u202ed\u007fe`;
const RAW = ["\u001B", "\u009B", "\u202E", "\u007F"];
const DIGEST = "sha256:00";

class Missing extends Data.TaggedError("Missing")<{ readonly id: string }> {}

const rawIn = (text: string): readonly string[] => RAW.filter((char) => text.includes(char));

const said = defineCommand({
  name: "said",
  summary: "answers a text",
  input: {},
  output: strip(Schema.Struct({ said: Schema.String })),
  exits: {},
  run: () => Effect.succeed({ said: HOSTILE }),
  render: (value) => value.said,
});

const noted = defineCommand({
  name: "noted",
  summary: "says a note",
  input: {},
  exits: {},
  run: () => Effect.void,
  render: () => "",
  notes: () => HOSTILE,
});

const failing = defineCommand({
  name: "failing",
  summary: "fails",
  input: {},
  exits: { Missing: 3 },
  run: () => Effect.fail(new Missing({ id: HOSTILE })),
  render: () => "",
});

const refusing = defineCommand({
  name: "refusing",
  summary: "refuses",
  input: {},
  exits: {},
  check: () =>
    Effect.fail(new Refused({ source: "args", path: [HOSTILE], expected: HOSTILE, text: HOSTILE })),
  run: () => Effect.void,
  render: () => "",
});

const dying = defineCommand({
  name: "dying",
  summary: "dies",
  input: {},
  exits: {},
  run: () => Effect.die(new Error(HOSTILE)),
  render: () => "",
});

const DocOut = Schema.Struct(DocumentOutput.fields);

const writing = defineCommand({
  name: "writing",
  summary: "writes a document",
  input: {},
  output: strip(DocOut),
  exits: {},
  run: () => Effect.succeed({ $schema: "https://example.test/doc.json" }),
  document: () => document("{}\n", { written: [{ path: HOSTILE, format: null, digest: DIGEST }] }),
  writesDocument: true,
});

const described = defineCommand({
  name: "described",
  summary: "sum\u009Bma\u007Fry",
  input: {},
  output: strip(
    Schema.Struct({ said: Schema.String.annotate({ description: "b\u009Bc\u007Fd" }) }),
  ),
  exits: {},
  run: () => Effect.succeed({ said: "x" }),
});

const program = defineProgram({
  name: "tool",
  version: "1.0.0",
  exits: { refused: 2, defect: 70 },
  exitLabels: { 0: "done", 3: "missing" },
  commands: [said, noted, failing, refusing, dying, writing, described],
});

const run = async (...argv: readonly string[]): Promise<Call> => {
  const result = await call(program, { argv });
  return result;
};

describe("a JSON answer", () => {
  test("holds each character escaped, none raw, and parses to the original", async () => {
    const result = await run("said", "--json");
    const out = result.out.join("");
    expect(out).toBe(`{\n  "said": "${ESCAPED}"\n}\n`);
    expect(JSON.parse(out)).toStrictEqual({ said: HOSTILE });
  });
});

describe("the other JSON on stdout", () => {
  test("the record of --out holds no raw control character and keeps the path", async () => {
    const path = "a\u009B.json";
    const result = await run("writing", "--out", path);
    const out = result.out.join("");
    expect(rawIn(out)).toStrictEqual([]);
    expect(out).toContain(String.raw`a\u009b.json`);
    expect(JSON.parse(out)).toMatchObject({ path });
  });

  test("the contracts of --json-schema keep a schema's description", async () => {
    const result = await run("described", "--json-schema");
    const out = result.out.join("");
    expect(rawIn(out)).toStrictEqual([]);
    expect(out).toContain(String.raw`b\u009bc\u007fd`);
    expect(JSON.parse(out)).toMatchObject({
      output: { properties: { said: { description: "b\u009Bc\u007Fd" } } },
    });
  });
});

/** What the test reads of the program's contracts. */
const Contracts = Schema.Struct({
  commands: Schema.Array(
    Schema.Struct({ name: Schema.Array(Schema.String), output: Schema.Unknown }),
  ),
});

describe("the contracts of the whole program", () => {
  test("hold no raw control character and keep a schema's description", async () => {
    const result = await run("--json-schema");
    const out = result.out.join("");
    expect(rawIn(out)).toStrictEqual([]);
    expect(out).toContain(String.raw`b\u009bc\u007fd`);
    const { commands } = Schema.decodeUnknownSync(Contracts)(JSON.parse(out));
    expect(commands.find((each) => each.name.join(" ") === "described")).toMatchObject({
      output: { properties: { said: { description: "b\u009Bc\u007Fd" } } },
    });
  });
});

const lines = [
  { kind: "note", name: "noted", value: { text: HOSTILE } },
  { kind: "error", name: "failing", value: { fields: { id: HOSTILE } } },
  {
    kind: "refused",
    name: "refusing",
    value: { path: [HOSTILE], expected: HOSTILE, text: HOSTILE },
  },
  { kind: "written", name: "writing", value: { path: HOSTILE, digest: DIGEST } },
];

/** A defect's text is Effect's rendering of the error, which holds the message among its stack. */
const DefectLine = Schema.Struct({ kind: Schema.Literal("defect"), text: Schema.String });

describe("the message lines", () => {
  test.each(lines)(
    "the $kind line holds no raw control character and parses to the original",
    async ({ kind, name, value }) => {
      const result = await run(name, "--json");
      const err = result.err.join("");
      expect(rawIn(err)).toStrictEqual([]);
      expect(err).toContain(ESCAPED);
      expect(JSON.parse(err)).toMatchObject({ kind, ...value });
    },
  );

  test("the defect line holds no raw control character and parses to the original", async () => {
    const result = await run("dying", "--json");
    const err = result.err.join("");
    expect(rawIn(err)).toStrictEqual([]);
    expect(err).toContain(ESCAPED);
    expect(Schema.decodeUnknownSync(DefectLine)(JSON.parse(err)).text).toContain(HOSTILE);
  });
});
