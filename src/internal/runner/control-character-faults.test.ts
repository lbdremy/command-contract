// Runners that each break one rule on control characters, and the cases that fail for it.
import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { runner as commander } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";
import type { Runner } from "../../index.ts";
import { withoutControls } from "../control-characters.ts";

/** The package's runner, every text it writes on either stream rewritten. */
const rewriting =
  (rewrite: (text: string) => string): Runner["run"] =>
  (program, io) =>
    commander.run(program, {
      ...io,
      out: { ...io.out, write: (text) => io.out.write(rewrite(text)) },
      err: { ...io.err, write: (text) => io.err.write(rewrite(text)) },
    });

/** The escapes of DEL, the C1 controls and the bidirectional controls, as JSON holds them. */
const ESCAPES = /\\u(?<digits>007f|00[89][\da-f]|061c|200[ef]|202[a-e]|206[6-9])/gu;

const unescaped = (text: string): string =>
  text.replaceAll(ESCAPES, (_, digits: string) =>
    String.fromCodePoint(Number.parseInt(digits, 16)),
  );

/** Leaves the characters raw in JSON, as `JSON.stringify` writes them. */
const rawInJson = rewriting(unescaped);

/** Where the private-use characters that carry the control characters start. */
const CARRIED = 0xf_00_00;

/** The text with each control character carried by a private-use one, which no cleaning removes. */
const carried = (text: string): string =>
  Array.from(text, (char) =>
    withoutControls(char) === ""
      ? String.fromCodePoint(CARRIED + (char.codePointAt(0) ?? 0))
      : char,
  ).join("");

/** The text with `land` of each carried character in its place. */
const landed = (text: string, land: (control: string) => string): string =>
  Array.from(text, (char) => {
    const code = char.codePointAt(0) ?? 0;
    return code >= CARRIED ? land(String.fromCodePoint(code - CARRIED)) : char;
  }).join("");

const unchanged = (text: string): string => text;

/** The options whose answer is JSON, and not a text. */
const JSON_OPTIONS = new Set(["--json", "--out"]);

/** Writes, in place of each control character of a text, what `land` answers for it: the words of
 *  the call, what a command says while it runs, its render and its help. Nothing is carried in a
 *  call whose answer is JSON, which runs through the same functions all the same: a defect's text
 *  holds its stack, which `defect.line` compares between the two modes. */
const landing =
  (land: (control: string) => string): Runner["run"] =>
  (program, io) => {
    const carry = io.argv.some((word) => JSON_OPTIONS.has(word)) ? unchanged : carried;
    const commands = program.commands.map((command): typeof command => {
      const { help, render } = command;
      return {
        ...command,
        run: (context) =>
          command.run({
            ...context,
            progress: (text) => context.progress(carry(text)),
            say: (text) => context.say(carry(text)),
          }),
        ...(help === undefined ? {} : { help: carry(help) }),
        ...(render === undefined
          ? {}
          : { render: (value, terminal) => carry(render(value, terminal)) }),
      };
    });
    return rewriting((text) => landed(text, land))(
      { ...program, commands },
      { ...io, argv: io.argv.map((word) => carry(word)) },
    );
  };

const faulty: readonly (readonly [string, Runner, readonly string[]])[] = [
  ["raw characters in JSON", { run: rawInJson }, ["json.control-characters"]],
  ["raw characters in text", { run: landing((control) => control) }, ["text.control-characters"]],
  ["a mark for each character", { run: landing(() => "\uFFFD") }, ["text.control-characters"]],
];

describe("the suite catches a runner that lets a control character through", () => {
  const rows = faulty.map(([fault, runner, ids]) => ({
    fault,
    runner,
    ids,
    failing: ids.join(" and "),
  }));
  test.each(rows)("$fault: fails $failing alone", async ({ runner, ids }) => {
    const report = await Effect.runPromise(conformance(runner));
    const failed = report.cases.filter((entry) => !entry.held);
    expect(failed.map((entry) => entry.id)).toStrictEqual(ids);
    expect(report.held).toBe(report.cases.length - ids.length);
  });
});
