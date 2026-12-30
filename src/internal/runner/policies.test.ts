import { Effect } from "effect";
import * as Schema from "effect/Schema";
import { describe, expect, test, vi } from "vitest";
import type { Mock } from "vitest";
import { defineCommand, defineGroup, defineProgram, reject, strip } from "../../index.ts";
import type { Program } from "../../index.ts";
import { call } from "./testing/memory-io.ts";
import { programOf } from "./testing/todos.ts";

type Spy = Mock<(input: unknown) => Effect.Effect<string>>;

const spy = (): Spy =>
  vi.fn<(input: unknown) => Effect.Effect<string>>(() => Effect.succeed("done"));

/** A program, and the spy its command's run calls. */
interface Spied {
  readonly run: Spy;
  readonly program: Program<never>;
}

/** The first line of stderr, parsed. */
const firstLine = (err: readonly string[]): unknown => {
  const [line] = err.join("").split("\n");
  return JSON.parse(line ?? "");
};

/** The names of the properties of a catalogue entry's input. */
const inputPropertyNames = (out: readonly string[]): readonly string[] => {
  const parsed: unknown = JSON.parse(out.join(""));
  const input: unknown = Reflect.get(new Object(parsed), "input");
  return Object.keys(new Object(Reflect.get(new Object(input), "properties")));
};

describe("an undeclared option under strip is dropped alone", () => {
  const run = spy();
  const tagTodo = defineCommand({
    name: "tag-todo",
    summary: "tag a todo",
    input: {
      args: reject(Schema.Tuple([Schema.String])),
      flags: strip(Schema.Struct({ to: Schema.String })),
    },
    exits: {},
    run: ({ input }) => run(input),
    output: strip(Schema.String),
    render: (text) => text,
  });
  const program = programOf([tagTodo]);

  const reaching: readonly { readonly argv: readonly string[] }[] = [
    { argv: ["tag-todo", "t1", "--to", "one", "--force"] },
    { argv: ["tag-todo", "t1", "--force=yes", "--to", "one"] },
    { argv: ["tag-todo", "--force", "t1", "--to", "one"] },
  ];

  test.each(reaching)("hands run the declared options only for $argv", async ({ argv }) => {
    run.mockClear();
    const result = await call(program, { argv });
    expect(result.code).toBe(0);
    expect(run).toHaveBeenCalledWith({
      args: ["t1"],
      flags: { to: "one" },
    });
  });

  test("reads the word after a bare undeclared option as a surplus argument", async () => {
    run.mockClear();
    const result = await call(program, {
      argv: ["tag-todo", "t1", "--force", "yes", "--to", "one"],
    });
    expect(result.code).toBe(2);
    expect(result.out).toStrictEqual([]);
    expect(result.err.join("")).toContain("yes");
    expect(run).not.toHaveBeenCalled();
  });
});

describe("env decodes the whole environment", () => {
  const TodosDb = Schema.Struct({
    TODOS_DB: Schema.String.annotate({ description: "The todos database" }),
  });
  const makeEnvCommand = (policy: typeof reject | typeof strip): Spied => {
    const run = spy();
    const command = defineCommand({
      name: "env-todo",
      summary: "read the environment",
      input: { env: policy(TodosDb) },
      exits: {},
      run: ({ input }) => run(input),
      output: strip(Schema.String),
      render: (text) => text,
    });
    return { run, program: programOf([command]) };
  };
  const full = { TODOS_DB: "db", PATH: "/bin" };

  test("refuses under reject a variable the contract does not name", async () => {
    const { run, program } = makeEnvCommand(reject);
    const result = await call(program, { argv: ["env-todo"], env: full });
    expect(result.code).toBe(2);
    expect(result.out).toStrictEqual([]);
    expect(result.err.join("")).toContain("PATH");
    expect(run).not.toHaveBeenCalled();
  });

  test("hands run the variable it names, under strip", async () => {
    const { run, program } = makeEnvCommand(strip);
    const result = await call(program, { argv: ["env-todo"], env: full });
    expect(result.code).toBe(0);
    expect(run).toHaveBeenCalledWith({ env: { TODOS_DB: "db" } });
  });

  test("runs under reject when the environment is only what the contract names", async () => {
    const { run, program } = makeEnvCommand(reject);
    const result = await call(program, {
      argv: ["env-todo"],
      env: { TODOS_DB: "db" },
    });
    expect(result.code).toBe(0);
    expect(run).toHaveBeenCalledWith({ env: { TODOS_DB: "db" } });
  });

  test("does not count a variable whose value is undefined", async () => {
    const { run, program } = makeEnvCommand(reject);
    const result = await call(program, {
      argv: ["env-todo"],
      env: { TODOS_DB: "db", PATH: undefined },
    });
    expect(result.code).toBe(0);
    expect(run).toHaveBeenCalledWith({ env: { TODOS_DB: "db" } });
  });
});

describe("the other policies, as declared", () => {
  const Body = Schema.Struct({ name: Schema.String });
  const runs = { args: spy(), reject: spy(), strip: spy(), none: spy() };
  const program = programOf([
    defineCommand({
      name: "args-strip",
      summary: "strip the surplus arguments",
      input: { args: strip(Schema.Tuple([Schema.String])) },
      exits: {},
      run: ({ input }) => runs.args(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "stdin-reject",
      summary: "reject an undeclared key",
      input: { stdin: reject(Body) },
      exits: {},
      run: ({ input }) => runs.reject(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "stdin-strip",
      summary: "drop an undeclared key",
      input: { stdin: strip(Body) },
      exits: {},
      run: ({ input }) => runs.strip(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "no-stdin",
      summary: "read no stdin",
      input: {},
      exits: {},
      run: ({ input }) => runs.none(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
  ]);
  const extra = JSON.stringify({ name: "n", extra: 1 });

  test("drops a surplus argument under args strip", async () => {
    const result = await call(program, { argv: ["args-strip", "t1", "t2"] });
    expect(result.code).toBe(0);
    expect(runs.args).toHaveBeenCalledWith({ args: ["t1"] });
    expect(result.stdinReads()).toBe(0);
  });

  test("refuses under stdin reject an undeclared key, then text that is not JSON", async () => {
    const withKey = await call(program, {
      argv: ["stdin-reject"],
      stdin: extra,
    });
    expect(withKey.code).toBe(2);
    expect(withKey.out).toStrictEqual([]);
    expect(withKey.err.join("")).toContain("extra");
    expect(withKey.stdinReads()).toBe(1);

    const notJson = await call(program, {
      argv: ["stdin-reject"],
      stdin: "not json",
    });
    expect(notJson.code).toBe(2);
    expect(notJson.out).toStrictEqual([]);
    expect(notJson.err.join("")).toContain("stdin is not JSON");
    expect(notJson.stdinReads()).toBe(1);
    expect(runs.reject).not.toHaveBeenCalled();
  });

  test("hands run the JSON without the undeclared key under stdin strip", async () => {
    const result = await call(program, {
      argv: ["stdin-strip"],
      stdin: extra,
    });
    expect(result.code).toBe(0);
    expect(runs.strip).toHaveBeenCalledWith({ stdin: { name: "n" } });
    expect(result.stdinReads()).toBe(1);
  });

  test("does not evaluate stdin for a command that declares none", async () => {
    const result = await call(program, { argv: ["no-stdin"], stdin: extra });
    expect(result.code).toBe(0);
    expect(result.stdinReads()).toBe(0);
    expect(runs.none).toHaveBeenCalledTimes(1);
  });

  test("does not evaluate stdin for a refused call", async () => {
    const result = await call(program, {
      argv: ["stdin-strip", "surplus"],
      stdin: extra,
    });
    expect(result.code).toBe(2);
    expect(result.stdinReads()).toBe(0);
  });
});

describe("a word that starts with - is an option, under every policy, but a lone -", () => {
  const runs = { num: spy(), tag: spy(), opts: spy() };
  const program = programOf([
    defineCommand({
      name: "num",
      summary: "take one argument, no options",
      input: { args: reject(Schema.Tuple([Schema.String])) },
      exits: {},
      run: ({ input }) => runs.num(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "opts",
      summary: "reject an undeclared option",
      input: {
        args: reject(Schema.Tuple([Schema.String])),
        flags: reject(Schema.Struct({ to: Schema.String })),
      },
      exits: {},
      run: ({ input }) => runs.opts(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "tag",
      summary: "drop an undeclared option",
      input: {
        args: reject(Schema.Tuple([Schema.String])),
        flags: strip(Schema.Struct({ to: Schema.String })),
      },
      exits: {},
      run: ({ input }) => runs.tag(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
  ]);
  const clear = (): void => {
    for (const run of Object.values(runs)) {
      run.mockClear();
    }
  };

  const refused: readonly { readonly argv: readonly string[]; readonly named: string }[] = [
    { argv: ["num", "-5"], named: "-5" },
    { argv: ["num", "t1", "-5"], named: "-5" },
    { argv: ["num", "t1", "-x"], named: "-x" },
    // A lone - is a positional argument: one too many here, refused whatever the flags' policy.
    { argv: ["tag", "t1", "-", "--to", "one"], named: "too many arguments: -" },
    { argv: ["opts", "-5", "--to", "one"], named: "-5" },
    { argv: ["opts", "t1", "--to", "one", "-5"], named: "-5" },
    { argv: ["opts", "t1", "--to", "-5"], named: "--to" },
    { argv: ["tag", "t1", "--to", "-5"], named: "--to" },
    { argv: ["tag", "-5", "--to", "one"], named: "missing" },
  ];
  test.each(refused)("refuses $argv, naming $named", async ({ argv, named }) => {
    clear();
    const result = await call(program, { argv });
    expect(result.code).toBe(2);
    expect(result.out).toStrictEqual([]);
    expect(result.err.join("")).toContain(named);
    expect(runs.num).not.toHaveBeenCalled();
    expect(runs.opts).not.toHaveBeenCalled();
    expect(runs.tag).not.toHaveBeenCalled();
  });

  const stripped: readonly { readonly argv: readonly string[] }[] = [
    { argv: ["tag", "-5", "t1", "--to", "one"] },
    { argv: ["tag", "t1", "-5", "--to", "one"] },
    { argv: ["tag", "t1", "--to", "one", "-5"] },
  ];
  test.each(stripped)("drops each option alone under strip for $argv", async ({ argv }) => {
    clear();
    const result = await call(program, { argv });
    expect(result.code).toBe(0);
    expect(runs.tag).toHaveBeenCalledWith({
      args: ["t1"],
      flags: { to: "one" },
    });
  });

  test("reads a lone - as a positional argument, the stdin operand", async () => {
    clear();
    const result = await call(program, { argv: ["num", "-"] });
    expect(result.code).toBe(0);
    expect(runs.num).toHaveBeenCalledWith({ args: ["-"] });
  });

  test("names both the undeclared option and the surplus word under reject", async () => {
    clear();
    const result = await call(program, {
      argv: ["opts", "t1", "--force", "yes", "--to", "one"],
    });
    expect(result.code).toBe(2);
    const err = result.err.join("");
    expect(err).toContain("--force");
    expect(err).toContain("yes");
    expect(runs.opts).not.toHaveBeenCalled();
  });
});

describe("-- ends the options, and an attached value may start with -", () => {
  const runs = { num: spy(), loose: spy(), opts: spy() };
  const program = programOf([
    defineCommand({
      name: "num",
      summary: "take one argument, no options",
      input: { args: reject(Schema.Tuple([Schema.String])) },
      exits: {},
      run: ({ input }) => runs.num(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "loose",
      summary: "drop a surplus argument",
      input: { args: strip(Schema.Tuple([Schema.String])) },
      exits: {},
      run: ({ input }) => runs.loose(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
    defineCommand({
      name: "opts",
      summary: "one argument, one valued option",
      input: {
        args: reject(Schema.Tuple([Schema.String])),
        flags: reject(Schema.Struct({ to: Schema.String })),
      },
      exits: {},
      run: ({ input }) => runs.opts(input),
      output: strip(Schema.String),
      render: (text) => text,
    }),
  ]);
  const clear = (): void => {
    for (const run of Object.values(runs)) {
      run.mockClear();
    }
  };

  const reaching: readonly {
    readonly argv: readonly string[];
    readonly name: keyof typeof runs;
    readonly input: unknown;
  }[] = [
    { argv: ["num", "--", "-x"], name: "num", input: { args: ["-x"] } },
    { argv: ["num", "t1", "--"], name: "num", input: { args: ["t1"] } },
    { argv: ["num", "--", "--"], name: "num", input: { args: ["--"] } },
    { argv: ["num", "--", "-h"], name: "num", input: { args: ["-h"] } },
    { argv: ["loose", "--", "t1", "-x"], name: "loose", input: { args: ["t1"] } },
    {
      argv: ["opts", "--to", "one", "--", "-x"],
      name: "opts",
      input: { args: ["-x"], flags: { to: "one" } },
    },
    { argv: ["opts", "--to=-5", "t1"], name: "opts", input: { args: ["t1"], flags: { to: "-5" } } },
  ];
  test.each(reaching)("hands run what $argv gives", async ({ argv, name, input }) => {
    clear();
    const result = await call(program, { argv });
    expect(result.code).toBe(0);
    expect(runs[name]).toHaveBeenCalledWith(input);
  });

  const refused: readonly { readonly argv: readonly string[]; readonly named: string }[] = [
    { argv: ["num", "--", "t1", "-x"], named: "too many arguments: -x" },
    { argv: ["num", "--", "t1", "--"], named: "too many arguments: --" },
    { argv: ["opts", "t1", "--to", "one", "--", "x"], named: "too many arguments: x" },
    { argv: ["opts", "--", "t1", "--to", "one"], named: "too many arguments: --to one" },
    { argv: ["opts", "t1", "--to", "-5"], named: "'--to <to>' argument missing" },
  ];
  test.each(refused)("refuses $argv, saying $named", async ({ argv, named }) => {
    clear();
    const result = await call(program, { argv });
    expect(result.code).toBe(2);
    expect(result.out).toStrictEqual([]);
    expect(result.err.join("")).toContain(named);
    for (const run of Object.values(runs)) {
      expect(run).not.toHaveBeenCalled();
    }
  });
});

// Read wherever they stand.
function traced(): { readonly program: Program<never>; readonly seen: unknown[] } {
  const seen: unknown[] = [];
  const show = defineCommand({
    name: "show",
    summary: "show",
    input: { args: reject(Schema.Tuple([Schema.String])) },
    output: strip(Schema.String),
    exits: {},
    run: (context) =>
      Effect.sync(() => {
        seen.push({ input: context.input, program: context.program });
        return "shown";
      }),
  });
  const program = defineProgram({
    name: "todos",
    version: "1.0.0",
    exits: { refused: 2, defect: 70 },
    exitLabels: { 0: "shown" },
    options: reject(
      Schema.Struct({
        verbose: Schema.optionalKey(Schema.Boolean),
        trace: Schema.Literals(["off", "on"]).pipe(
          Schema.withDecodingDefaultType(Effect.succeed("off" as const)),
        ),
      }),
    ),
    commands: [defineGroup({ name: "runs", summary: "Runs", commands: [show] })],
  });
  return { program, seen };
}

describe("the program's options", () => {
  test.each([
    { argv: ["--trace", "on", "runs", "show", "a"], options: { trace: "on" } },
    {
      argv: ["runs", "--trace=on", "show", "a", "--verbose"],
      options: { verbose: true, trace: "on" },
    },
    { argv: ["runs", "show", "a"], options: { trace: "off" } },
  ])(
    "hands run a valued option, spaced or attached, and its default: $argv",
    async ({ argv, options }) => {
      const { program, seen } = traced();
      const result = await call(program, { argv });
      expect(result.code).toBe(0);
      expect(seen).toStrictEqual([{ input: { args: ["a"] }, program: options }]);
    },
  );

  test("leaves a word after -- to the command", async () => {
    const { program, seen } = traced();
    const result = await call(program, { argv: ["runs", "show", "--", "--verbose"] });
    expect(result.code).toBe(0);
    expect(seen).toStrictEqual([{ input: { args: ["--verbose"] }, program: { trace: "off" } }]);
  });

  test.each([
    { argv: ["runs", "show", "a", "--trace", "loud"] },
    { argv: ["runs", "show", "a", "--trace"] },
  ])(
    "refuses a value that does not decode, and a valued option given none: $argv",
    async ({ argv }) => {
      const { program, seen } = traced();
      const result = await call(program, { argv: [...argv, "--json"] });
      expect(result.code).toBe(2);
      expect(result.out).toStrictEqual([]);
      expect(firstLine(result.err)).toMatchObject({
        kind: "refused",
        source: "flags",
        path: ["--trace"],
      });
      expect(seen).toStrictEqual([]);
    },
  );

  test("are listed in the program's help", async () => {
    const { program } = traced();
    const help = await call(program, { argv: ["--help"] });
    expect(help.code).toBe(0);
    expect(help.out.join("")).toContain("--verbose");
    expect(help.out.join("")).toContain("--trace <trace>");
  });
});

/** A program whose one command takes the negated switch `--no-probe`. */
function probing(): Spied {
  const run = spy();
  const command = defineCommand({
    name: "estimate",
    summary: "estimate",
    input: {
      flags: reject(
        Schema.Struct({
          noProbe: Schema.optionalKey(Schema.Boolean.annotate({ description: "Skip the probe" })),
          dryRun: Schema.optionalKey(Schema.Boolean),
        }),
      ),
    },
    output: strip(Schema.String),
    exits: {},
    run: ({ input }) => run(input),
  });
  return { program: programOf([command]), run };
}

// Fix: a negated switch, `--no-probe`, which Commander keeps under its positive attribute.
describe("a negated switch", () => {
  test("reaches run as true when given", async () => {
    const { program, run } = probing();
    const result = await call(program, { argv: ["estimate", "--no-probe"] });
    expect(result.code).toBe(0);
    expect(run).toHaveBeenCalledWith({ flags: { noProbe: true } });
  });

  test("stays absent when not given", async () => {
    const { program, run } = probing();
    const result = await call(program, { argv: ["estimate", "--dry-run"] });
    expect(result.code).toBe(0);
    expect(run).toHaveBeenCalledWith({ flags: { dryRun: true } });
  });

  test("is refused with a value, as any switch is", async () => {
    const { program, run } = probing();
    const result = await call(program, { argv: ["estimate", "--no-probe=yes"] });
    expect(result.code).toBe(2);
    expect(run).not.toHaveBeenCalled();
  });

  test("shows as --no-probe in help, the catalogue and the usage spec", async () => {
    const { program } = probing();
    const help = await call(program, { argv: ["estimate", "--help"] });
    expect(help.out.join("")).toContain("--no-probe");
    expect(help.out.join("")).toContain("Skip the probe");
    const entry = await call(program, { argv: ["estimate", "--json-schema"] });
    expect(inputPropertyNames(entry.out)).toContain("no-probe");
    const spec = await call(program, { argv: ["--usage-spec"] });
    expect(spec.out.join("")).toContain(`flag --no-probe help="Skip the probe"`);
  });
});
