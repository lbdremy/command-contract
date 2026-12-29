// Runners that each break one rule on control characters, and the cases that fail for it.
import { Effect } from "effect";
import { describe, expect, test } from "vitest";
import { runner as commander } from "../../commander.entry.ts";
import { conformance } from "../../conformance.entry.ts";
import type { Runner } from "../../index.ts";
import { withoutControls } from "../control-characters.ts";
import { cleanedForm } from "./cleaned-answer.ts";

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

/** The escapes of the bidirectional isolates alone. */
const ISOLATE_ESCAPES = /\\u(?<digits>206[6-9])/gu;

/** Leaves the bidirectional isolates raw in JSON, and escapes the rest of the set. */
const isolatesRawInJson = rewriting((text) =>
  text.replaceAll(ISOLATE_ESCAPES, (_, digits: string) =>
    String.fromCodePoint(Number.parseInt(digits, 16)),
  ),
);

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

/** Leaves the bidirectional isolates in what `say` writes, and removes the rest of the set. */
const isolatesInText: Runner["run"] = (program, io) => {
  const commands = program.commands.map((command): typeof command => ({
    ...command,
    run: (context) =>
      command.run({
        ...context,
        say: (text) => context.say(text.replaceAll(/[\u2066-\u2069]/gu, carried)),
      }),
  }));
  return rewriting((text) => landed(text, unchanged))({ ...program, commands }, io);
};

/** Removes the tabs of what it writes, which are to be kept. */
const withoutTabs = rewriting((text) => text.replaceAll("\t", ""));

/** Hands `render` the value `run` succeeded with, whatever the runner hands it. */
const exactForRender: Runner["run"] = (program, io) => {
  const commands = program.commands.map((command): typeof command => {
    const { render } = command;
    const answered: unknown[] = [];
    return {
      ...command,
      run: (context) =>
        command.run(context).pipe(
          Effect.tap((value) =>
            Effect.sync(() => {
              answered.push(value);
            }),
          ),
        ),
      ...(render === undefined
        ? {}
        : { render: (_, terminal) => render(answered.at(-1), terminal) }),
    };
  });
  return commander.run({ ...program, commands }, io);
};

/** Hands each verdict the value without its control characters. */
const cleanedForVerdicts: Runner["run"] = (program, io) => {
  const commands = program.commands.map((command): typeof command => {
    const { verdicts } = command;
    if (verdicts === undefined) {
      return command;
    }
    const cleaned = Object.entries(verdicts).map(
      ([code, holds]): readonly [string, (value: unknown) => boolean] => [
        code,
        (value): boolean => {
          const form = cleanedForm(value);
          return holds(form.tag === "Cleaned" ? form.form : value);
        },
      ],
    );
    return { ...command, verdicts: Object.fromEntries(cleaned) };
  });
  return commander.run({ ...program, commands }, io);
};

/** What follows U+001B in the sequences that move the cursor or erase. */
const MOVEMENT = /^\[\d*[A-K]/u;

/** The text with the U+001B of each cursor movement carried past the cleaning. */
const movementsCarried = (text: string): string =>
  text
    .split("\u001B")
    .map((part, index) =>
      index === 0 ? part : `${MOVEMENT.test(part) ? carried("\u001B") : "\u001B"}${part}`,
    )
    .join("");

/** Lets the cursor movements of a render through. */
const movementsFromRender: Runner["run"] = (program, io) => {
  const commands = program.commands.map((command): typeof command => {
    const { render } = command;
    return render === undefined
      ? command
      : { ...command, render: (value, terminal) => movementsCarried(render(value, terminal)) };
  });
  return rewriting((text) => landed(text, (control) => control))({ ...program, commands }, io);
};

/** Decides the colours of stderr from what is known of stdout. */
const coloursOfStdout: Runner["run"] = (program, io) =>
  commander.run(program, { ...io, err: { ...io.err, color: io.out.color } });

/** Says of stdout that it is a terminal, or that it is none, whatever it is. */
const terminalSaid =
  (isTerminal: boolean): Runner["run"] =>
  (program, io) =>
    commander.run(program, { ...io, out: { ...io.out, isTerminal } });

const EVERY_TEXT = ["text.control-characters", "colours.per-stream", "colours.foreign-value"];

const faulty: readonly (readonly [string, Runner, readonly string[]])[] = [
  ["raw characters in JSON", { run: rawInJson }, ["json.control-characters"]],
  ["the isolates raw in JSON", { run: isolatesRawInJson }, ["json.control-characters"]],
  ["the isolates left in text", { run: isolatesInText }, ["text.control-characters"]],
  [
    "tabs removed",
    { run: withoutTabs },
    ["text.control-characters", "document.control-characters"],
  ],
  ["raw characters in text", { run: landing((control) => control) }, EVERY_TEXT],
  ["a mark for each character", { run: landing(() => "\uFFFD") }, EVERY_TEXT],
  // What `run` succeeded with is not reduced by the output contract either.
  [
    "the exact value for render",
    { run: exactForRender },
    ["output.strip.reduced", "colours.foreign-value"],
  ],
  ["a cleaned value for a verdict", { run: cleanedForVerdicts }, ["colours.foreign-value"]],
  ["a cursor movement from a render", { run: movementsFromRender }, ["colours.per-stream"]],
  ["stderr's colours from stdout", { run: coloursOfStdout }, ["colours.per-stream"]],
  ["a redirected document cleaned", { run: terminalSaid(true) }, ["document.control-characters"]],
  ["a document left on a terminal", { run: terminalSaid(false) }, ["document.control-characters"]],
];

describe("the suite catches a runner that mishandles a control character or a colour", () => {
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
