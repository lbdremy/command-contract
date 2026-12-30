# command-contract

Declare a command line as typed commands, and get the parsing, the help, the errors and the JSON
answers from the declaration. Each command states its arguments, flags, environment, stdin, output
and errors as [Effect Schema](https://effect.website/docs/schema/introduction/) contracts; the
runner decodes the call against them, runs the command, and writes what it returns, on
[commander](https://github.com/tj/commander.js).

```sh
npm install @lbdremy/command-contract effect
```

## A command

```ts
import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import { defineCommand, defineProgram, reject, strip } from "@lbdremy/command-contract";
import { processIo, runner, writeDefect } from "@lbdremy/command-contract/commander";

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
    if (name === "nobody") return Effect.fail(new Unknown({ name }));
    const greeting = `Hello, ${name}`;
    return Effect.succeed({ greeting: input.flags.loud === true ? greeting.toUpperCase() : greeting });
  },
  texts: { Unknown: ({ name }) => `no one called ${name} here` },
  render: ({ greeting }) => greeting,
});

const program = defineProgram({
  name: "hello",
  version: "1.0.0",
  exits: { refused: 2, defect: 70 },
  exitLabels: { 0: "greeted", 3: "no one by that name" },
  commands: [greet],
});

try {
  process.exitCode = await Effect.runPromise(runner.run(program, processIo(process)));
} catch (error) {
  writeDefect(process, error);
  process.exitCode = 70;
}
```

```console
$ hello greet Ada --loud
HELLO, ADA
$ hello greet nobody
no one called nobody here
$ echo $?
3
$ hello greet nobody --json
{"kind":"error","error":"Unknown","exit":3,"fields":{"name":"nobody"},"written":[]}
$ hello greet Ada --lound
error: unknown option '--lound'
(Did you mean --loud?)
```

The runner answers a bug inside a call itself, with the program's `defect` code. An error that
escapes the runner reaches the `catch` of your program instead. There, `writeDefect` writes
`defect: ` and the error's message on stderr, without the characters that a terminal acts on. It
sets no exit code, so the example sets the `defect` code of its program, which is 70.

A program labels 0 and every code its commands declare, in `exitLabels`. The type checker refuses a
program that misses one, as long as it knows the codes: a command annotated as a plain `Command`, or
an exit typed `number`, hides them. The program then stops on every call with its `defect` code, and
names the command and the code that has no label.

Every command answers `--help`, `--json` (its output on stdout, its messages as JSON lines on
stderr) and `--json-schema` (its contracts as JSON Schema, and nothing run). The program prints
its [usage](https://usage.jdx.dev) spec with `--usage-spec`, from which shell completions and a
manual are generated.

## A command's texts

Each text of a command has its own place. `summary` is the line a list of commands shows. `help`
is what `--help` prints at the terminal. `topics` are the long help by topic. `manual` is the entry
written by hand for the reference. The usage spec writes it as `help_md`, and the terminal never
shows it. A group declares `summary`, `help` and `manual` the same way. A `manual` that is empty or
only white space stops the program with its `defect` code, before it answers anything. When a script
calls `usageSpec(program)` to write the spec, the function throws an error with the same message.

```ts
const build = defineCommand({
  name: "build",
  summary: "Build the site",
  help: "Builds every page into out/, then checks the links.",
  manual:
    "Writes every page of the site into `out/`, then follows each link.\n\n" +
    "A broken link fails the build, so a published site never points nowhere.",
  // input, output, exits, run, render
});
```

```sh
site --usage-spec > site.usage.kdl
usage generate md -f site.usage.kdl --out-file docs/reference.md
```

The reference opens `site build` with the manual entry, then its topics. The codes the program
labels in `exitLabels` appear as the entry's Exit Status table, after the program's own `refused`
and `defect` codes, which usage lists first. `site build --help` still ends with its `Exit codes:`
block.

## Text from elsewhere, and colours

A command often shows text that you did not write, such as a commit message or a file name. That
text can hold control characters, which a terminal acts on. They can erase a line or change the
order in which it is read. So the runner removes them from everything it writes as text, and you
have nothing to turn on. It keeps newlines and tabs.

In JSON the characters are escaped instead, so a parser still reads the original value. A
document is what a command answers through its `document` hook. It is cleaned only when it is
shown on a terminal, so `tool export > file` keeps its exact bytes, and so does
`tool export --out file`.

You can write colours in `render` and `notes`, with any library or with Node's `styleText`:

```ts
import { styleText } from "node:util";

const check = defineCommand({
  // name, summary, input, output, exits, run
  render: (finding) => `${styleText("red", "blocking")}: ${finding.message}`,
  notes: (finding) =>
    `${styleText("yellow", "checked", { stream: process.stderr })} ${finding.file}`,
});
```

`styleText` looks at stdout unless it is told of another stream. The text of `notes` is written on
stderr, which is why the example names `process.stderr` there. If you write the colour yourself,
`terminal.color` tells you whether the stream takes colours. It speaks of stdout in `render` and
of stderr in `notes`.

The values that these two functions receive are already cleaned, so a message cannot bring a
colour of its own. `run`, `verdicts`, `handsOver`, the sentences in `texts` and `--json` keep the
exact value. The runner keeps your colours when the stream is a terminal and NO_COLOR is unset,
and an empty NO_COLOR counts as set. It removes them whole everywhere else.

Do not write colours in any other text, such as `progress`, `say` or the sentence of an error. The
runner cannot tell there which part you wrote, so it removes only the control character that starts
the colour, and the rest stays in the text. A red `x` would show as `[31mx[39m`, on a terminal too.

The runner also removes your colours when it cannot clean the value. That happens to the notes
beside a document, and to a command that answers a value without an output contract. It happens
too when the encoded output holds more than plain data and dates, such as a `Uint8Array` or an
instance of a class. The last case is a cleaned output in which two keys become equal, or that the
contract no longer accepts. `render` and `notes` then receive the exact value. `terminal.color`
still says whether the stream takes colours.

## Three entries

| Import                                  | What it holds                                                                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@lbdremy/command-contract`             | Declaring commands, groups and programs: `defineCommand`, `defineGroup`, `defineProgram`, the source policies `reject` and `strip`, and the types of the contract. |
| `@lbdremy/command-contract/commander`   | The runner, on commander; `processIo`, the process as the runner reads it; and `writeDefect`, for an error that escaped the runner.                                |
| `@lbdremy/command-contract/conformance` | `conformance(runner)`: the suite a runner must pass, one case per behaviour, each with its id.                                                                     |

The contract does not depend on the runner. A runner written another way, or in another language,
is held to the same cases by the conformance suite.

## Requirements

Node 22.12 or later. `effect` 4 is a peer dependency; `commander` comes with the package.

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
