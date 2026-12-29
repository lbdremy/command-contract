// A document has no control character on a terminal, and its exact bytes everywhere else.
import { Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";
import { runner } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";
import { document, DocumentOutput, strip } from "../../index.ts";
import type { Command, Io } from "../../index.ts";
import { written } from "../written.ts";
import { call, memoryIo, withoutServices } from "./testing/memory-io.ts";
import type { MemoryIoOptions } from "./testing/memory-io.ts";
import { programOf } from "./testing/todos.ts";

/** A byte order mark, a C1 control, a colour sequence and a carriage return, and no newline. */
const EXACT = "\uFEFFa\u009Bb\u001B[31m\r\nc";
const CLEANED = "\uFEFFab[31m\nc";

const TERMINAL = { isTerminal: true, color: false };
const COLOUR_TERMINAL = { isTerminal: true, color: true };
const PIPE = { isTerminal: false, color: false };

const AS_STRING = { given: "a string", bytes: EXACT };
const AS_BYTES = { given: "bytes", bytes: new TextEncoder().encode(EXACT) };

/** A command that writes `bytes` as its document. */
const answering = (bytes: () => string | Uint8Array): Command => ({
  name: "emit",
  summary: "answers a document",
  input: {},
  output: strip(DocumentOutput),
  exits: {},
  run: () => Effect.succeed({ $schema: "https://example.test/doc.json" }),
  document: () => document(bytes()),
  writesDocument: true,
});

const CALLS = [
  ["emit"],
  ["emit", "--json"],
  ["emit", "--out", "-"],
  ["emit", "--out", "-", "--json"],
];

const rows = [AS_STRING, AS_BYTES].flatMap(({ given, bytes }) =>
  CALLS.map((argv) => ({ given, bytes, argv, called: argv.join(" ") })),
);

describe("a document on stdout", () => {
  test.each(rows)("$called, given as $given, is cleaned on a terminal", async (row) => {
    const options: MemoryIoOptions = { argv: row.argv, outStream: TERMINAL };
    const result = await call(programOf([answering(() => row.bytes)]), options);
    expect(result.out.join("")).toBe(CLEANED);
    expect(result.code).toBe(0);
  });

  test.each(rows)("$called, given as $given, is exact off a terminal", async (row) => {
    const options: MemoryIoOptions = { argv: row.argv, outStream: PIPE };
    const result = await call(programOf([answering(() => row.bytes)]), options);
    expect(result.out.join("")).toBe(EXACT);
    expect(result.code).toBe(0);
  });
});

const fileRows = [AS_STRING, AS_BYTES].flatMap(({ given, bytes }) =>
  [
    { where: "on a terminal", outStream: TERMINAL },
    { where: "off a terminal", outStream: PIPE },
  ].flatMap(({ where, outStream }) =>
    [
      ["emit", "--out", "doc.txt"],
      ["emit", "--out", "doc.txt", "--json"],
    ].map((argv) => ({ given, bytes, where, outStream, argv, called: argv.join(" ") })),
  ),
);

describe("a document in a file", () => {
  test.each(fileRows)(
    "$called $where, given as $given, is exact and digested as it is",
    async ({ bytes, argv, outStream }) => {
      const memory = memoryIo({ argv, outStream });
      const files: Uint8Array[] = [];
      const io: Io = {
        ...memory.io,
        writeFile: (_, content) =>
          Effect.sync(() => {
            files.push(content);
          }),
      };
      const run = runner.run(programOf([answering(() => bytes)]), io);
      const code = await Effect.runPromise(withoutServices(run));
      expect(code).toBe(0);
      expect(files).toStrictEqual([AS_BYTES.bytes]);
      const record = await Effect.runPromise(written("doc.txt", AS_BYTES.bytes));
      expect(JSON.parse(memory.out.join(""))).toStrictEqual(record);
    },
  );
});

describe("an Io whose out is its err", () => {
  const Said = Schema.Struct({ said: Schema.String });
  const red = "\u001B[31mred\u001B[39m";
  const show: Command = {
    name: "show",
    summary: "shows an answer",
    input: {},
    output: strip(Said),
    exits: {},
    run: () => Effect.succeed({ said: "x" }),
    render: () => red,
  };
  const program = programOf([show, answering(() => "a\u009Bb")]);

  test.each([
    { called: "--help", argv: ["--help"], expected: "Commands:" },
    { called: "a coloured render", argv: ["show"], expected: `${red}\n` },
    { called: "a document", argv: ["emit"], expected: "ab" },
  ])("writes $called as stderr takes it", async ({ argv, expected }) => {
    const memory = memoryIo({ argv, outStream: PIPE, errStream: COLOUR_TERMINAL });
    const run = runner.run(program, { ...memory.io, out: memory.io.err });
    const code = await Effect.runPromise(withoutServices(run));
    expect(code).toBe(0);
    expect(memory.err.join("")).toContain(expected);
    expect(memory.out).toStrictEqual([]);
  });
});

describe("a document that is not UTF-8", () => {
  test.each([
    { where: "on a terminal", outStream: TERMINAL },
    { where: "off a terminal", outStream: PIPE },
  ])("is a defect $where", async ({ outStream }) => {
    const program = programOf([answering(() => new Uint8Array([0xff]))]);
    const result = await call(program, { argv: ["emit"], outStream });
    expect(result.code).toBe(program.exits.defect);
    expect(result.out).toStrictEqual([]);
  });
});

test("the package's runner passes the cases on control characters and colours", async () => {
  const report = await Effect.runPromise(conformance(runner));
  expect(report.cases.filter((entry) => !entry.held)).toStrictEqual([]);
  expect(report.cases.map((entry) => entry.id)).toStrictEqual(
    expect.arrayContaining([
      "text.control-characters",
      "json.control-characters",
      "document.control-characters",
      "colours.per-stream",
      "colours.foreign-value",
    ]),
  );
});
