// A program that writes one text from every place a text of a program comes from: what its commands
// answer and say, how they fail, and what its declarations hold.
import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import {
  defineCommand,
  defineGroup,
  defineProgram,
  Refused,
  reject,
  strip,
} from "../../../index.ts";
import type { Command, Program } from "../../../index.ts";

class Missing extends Data.TaggedError("Missing")<{ readonly id: string }> {}

/** The commands that write `text` while they run, or once they have run. */
const speaking = (text: string): readonly Command[] => [
  defineCommand({
    name: "rendered",
    summary: "renders the text",
    input: {},
    output: strip(Schema.Struct({ said: Schema.String })),
    exits: {},
    run: () => Effect.succeed({ said: text }),
    render: ({ said }) => said,
  }),
  defineCommand({
    name: "noted",
    summary: "notes the text",
    input: {},
    exits: {},
    run: () => Effect.void,
    render: () => "",
    notes: () => text,
  }),
  defineCommand({
    name: "progressing",
    summary: "says the text on stderr",
    input: {},
    output: strip(Schema.String),
    exits: {},
    run: ({ progress }) => Effect.as(progress(text), ""),
    render: () => "",
  }),
  defineCommand({
    name: "saying",
    summary: "says the text on stdout",
    input: {},
    output: strip(Schema.String),
    exits: {},
    run: ({ say }) => Effect.as(say(text), ""),
    render: () => "",
  }),
];

/** The commands that fail with `text`. */
const failing = (text: string): readonly Command[] => [
  defineCommand({
    name: "sentence",
    summary: "fails with a sentence",
    input: {},
    exits: { Missing: 3 },
    run: () => Effect.fail(new Missing({ id: "x" })),
    texts: { Missing: () => text },
    render: () => "",
  }),
  defineCommand({
    name: "sentences",
    summary: "fails with a sentence on each stream",
    input: {},
    exits: { Missing: 3 },
    run: () => Effect.fail(new Missing({ id: "x" })),
    texts: { Missing: () => ({ out: text, err: text }) },
    render: () => "",
  }),
  defineCommand({
    name: "untold",
    summary: "fails without a sentence",
    input: {},
    exits: { Missing: 3 },
    run: () => Effect.fail(new Missing({ id: text })),
    render: () => "",
  }),
  defineCommand({
    name: "dying",
    summary: "dies",
    input: {},
    exits: {},
    run: () => Effect.die(new Error(text)),
    render: () => "",
  }),
  defineCommand({
    name: "throwing",
    summary: "throws in its render",
    input: {},
    exits: {},
    run: () => Effect.void,
    render: () => {
      throw new Error(text);
    },
  }),
];

/** The commands whose declaration, or whose refusal, holds `text`. */
const declaring = (text: string): readonly Command[] => [
  defineCommand({
    name: "refusing",
    summary: "refuses",
    input: {},
    exits: {},
    check: () => Effect.fail(new Refused({ source: "args", path: [], expected: "", text })),
    run: () => Effect.void,
    render: () => "",
  }),
  defineCommand({
    name: "described",
    summary: text,
    help: text,
    examples: [text],
    topics: [{ name: "doors", text }],
    retiredOptions: { old: text },
    input: {
      args: strip(Schema.Tuple([Schema.String.annotate({ description: text })])),
      flags: reject(
        Schema.Struct({ to: Schema.optional(Schema.String.annotate({ description: text })) }),
      ),
    },
    exits: {},
    run: () => Effect.void,
    render: () => "",
  }),
  defineCommand({
    name: "reading",
    summary: "reads a file",
    input: { stdin: reject(Schema.Struct({}), { flag: "from" }) },
    exits: {},
    run: () => Effect.void,
    render: () => "",
  }),
];

/** The program, `text` in every place. Each command is named after what it does with the text. */
export const hostileProgram = (text: string): Program<never> =>
  defineProgram({
    name: "tool",
    version: `1.0.0${text}`,
    summary: text,
    exits: { refused: 2, defect: 70 },
    exitLabels: { 0: text, 3: text },
    helpCommand: true,
    refusalHint: text,
    commands: [
      ...speaking(text),
      ...failing(text),
      ...declaring(text),
      defineGroup({
        name: "group",
        summary: text,
        help: text,
        retired: { gone: text },
        commands: [
          defineCommand({
            name: "inner",
            summary: text,
            input: {},
            exits: {},
            run: () => Effect.void,
            render: () => "",
          }),
        ],
      }),
    ],
  });
