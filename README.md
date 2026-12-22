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
import { processIo, runner } from "@lbdremy/command-contract/commander";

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

const code = await Effect.runPromise(runner.run(program, processIo(process)));
process.exitCode = code;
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
only white space stops the program with its `defect` code, before it answers anything.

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

## Three entries

| Import                                  | What it holds                                                                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@lbdremy/command-contract`             | Declaring commands, groups and programs: `defineCommand`, `defineGroup`, `defineProgram`, the source policies `reject` and `strip`, and the types of the contract. |
| `@lbdremy/command-contract/commander`   | The runner, on commander, and `processIo`, the process as the runner reads it.                                                                                     |
| `@lbdremy/command-contract/conformance` | `conformance(runner)`: the suite a runner must pass, one case per behaviour, each with its id.                                                                     |

The contract does not depend on the runner. A runner written another way, or in another language,
is held to the same cases by the conformance suite.

## Requirements

Node 22.12 or later. `effect` 4 is a peer dependency; `commander` comes with the package.

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
