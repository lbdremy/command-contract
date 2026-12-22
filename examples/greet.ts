// The README's example: one command, declared, then run on the process. `pnpm typecheck` compiles
// it, so the README never shows code the package refuses.
import { Data, Effect } from "effect";
import * as Schema from "effect/Schema";
import { defineCommand, defineProgram, reject, strip } from "../src/index.ts";
import { processIo, runner } from "../src/commander.entry.ts";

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
    return Effect.succeed({
      greeting: input.flags.loud === true ? greeting.toUpperCase() : greeting,
    });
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

export const main: Effect.Effect<void> = runner
  .run(program, processIo(process))
  .pipe(Effect.map((code) => (process.exitCode = code)));
