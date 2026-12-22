// The library's own `any`s, kept: commands and groups of any services are taken together, and
// their services inferred (`Services`), which no `unknown` admits under their variance. The
// exception is the maintainer's, in .oxlintrc.json.
import { Data } from "effect";
import * as Schema from "effect/Schema";
import type { Effect } from "effect";
import type {
  CodesOf,
  Command,
  CommandDef,
  Document,
  ExitCode,
  Group,
  GuardedCall,
  GuardRefusal,
  Grouping,
  Inputs,
  OutputRequired,
  PreflightCall,
  Program,
  ProgramEnv,
  ProgramExits,
  ProgramUsage,
  Services,
  Shown,
  Source,
  StructContract,
  Tagged,
  Undeclared,
} from "../contracts/command.ts";
import type { RefusalSource } from "./messages.ts";
import type { Written } from "./written.ts";

/** Why a command's `check` refuses the call —
 *  where the refusal was found (`source`), the path in it (`path`), what was expected there
 *  (`expected`), and the sentence a person reads (`text`, without its newline). The runner writes
 *  it as a `refused` line under `--json` and as its text without, and exits the `refused` code. */
export class Refused extends Data.TaggedError("Refused")<{
  readonly source: RefusalSource;
  /** Keys as strings, an array's positions as numbers: `["verdicts", 0, "chosen"]`. */
  readonly path: readonly (string | number)[];
  readonly expected: string;
  readonly text: string;
}> {}

/** Why the program's preflight refuses a call — where the refusal was found (`source`), the path
 *  in it (`path`, a variable's name for `env`), what was expected there, the sentence a person
 *  reads (`text`, without its newline) and the code the call exits with (`exit`), which may differ
 *  from the program's `refused`. Written as `Refused` is, with its own code. */
export class PreflightRefused extends Data.TaggedError("PreflightRefused")<{
  readonly source: RefusalSource;
  readonly path: readonly (string | number)[];
  readonly expected: string;
  readonly text: string;
  readonly exit: ExitCode;
}> {}

/** What a `stdin` source binds to a flag: its name without dashes, and whether the document is
 *  required (it is not, unless said so). */
export interface Binding<
  F extends string | undefined = string | undefined,
  Q extends boolean = boolean,
> {
  readonly flag?: F;
  readonly required?: Q;
  /** The document is text, handed to the
   *  contract as read. See `Source.text`. */
  readonly text?: true;
  /** The flag takes `<file|->`, spaced
   *  or attached. See `Source.valueRequired`. */
  readonly valueRequired?: true;
}

/** Whether a bound document is required: `Q` as declared, and `false`, `Q`'s default, when the
 *  binding leaves it out. */
function requiredOf<Q extends boolean>(binding: Binding<string | undefined, Q> | undefined): Q;
function requiredOf(binding: Binding | undefined): boolean {
  return binding?.required ?? false;
}

function source<
  S extends Schema.Top,
  U extends Undeclared,
  F extends string | undefined,
  Q extends boolean,
>(contract: S, undeclared: U, binding: Binding<F, Q> | undefined): Source<S, U, F, Q> {
  const flag = binding?.flag;
  const bound: Source<S, U, F, Q> =
    flag === undefined
      ? { contract, undeclared }
      : {
          contract,
          undeclared,
          flag,
          required: requiredOf(binding),
        };
  // The gains' keys are present only when declared, so a library source stays as it was.
  return {
    ...bound,
    ...(binding?.text === true ? { text: true as const } : {}),
    ...(flag !== undefined && binding?.valueRequired === true
      ? { valueRequired: true as const }
      : {}),
  };
}

/** An argument, an option or a key the contract does not declare fails the decode. */
export function reject<
  S extends Schema.Top,
  const F extends string | undefined = undefined,
  const Q extends boolean = false,
>(contract: S, binding?: Binding<F, Q>): Source<S, "reject", F, Q> {
  return source(contract, "reject", binding);
}

/** What the contract does not declare is dropped. */
export function strip<
  S extends Schema.Top,
  const F extends string | undefined = undefined,
  const Q extends boolean = false,
>(contract: S, binding?: Binding<F, Q>): Source<S, "strip", F, Q> {
  return source(contract, "strip", binding);
}

/** `defineCommand` for commands whose run reads
 *  the program's preflight value as a `P` (`RunContext.preflight`). Curried, so that `P` is fixed
 *  once and everything else is still inferred from the definition. Reached as
 *  `defineCommand.expecting<P>()`, so that the library's names stay its own.
 *
 *  The command's codes are its definition's
 *  alone (`NoInfer`): a command written inline among a program's commands would otherwise take
 *  them from the place it stands in, any code. */
function expecting<P>(): <
  const I extends Inputs,
  A,
  E extends Tagged = never,
  O extends Source<Schema.Top> | undefined = undefined,
  R = never,
  XS extends Readonly<Record<string, ExitCode>> = Readonly<Record<string, ExitCode>>,
  XV extends ExitCode = never,
>(
  definition: CommandDef<I, A, E, O, R, P> &
    CodesDeclared<O, A, XS, XV> &
    ExitsNamed<E, XS> &
    OutputRequired<O, A>,
) => Command<R, P, NoInfer<XS[keyof XS] | XV>> {
  return (definition) => definition;
}

/** A definition's codes as written, so that
 *  `defineCommand` infers them as literals: `XS`, `exits` itself, whose values are the codes, and
 *  `XV`, the keys of `verdicts`. `CommandDef` asks `exits` for every error, `ExitsNamed` for no
 *  other. */
interface CodesDeclared<O, A, XS extends Readonly<Record<string, ExitCode>>, XV extends ExitCode> {
  readonly exits: { readonly [K in keyof XS]: XS[K] };
  readonly verdicts?: Readonly<Record<XV, (value: Shown<O, A>) => boolean>>;
}

/** What `exits` may not hold, when run fails
 *  with some error: a key that names none of them. `CodesDeclared`'s `exits` knows every key it is
 *  given, so the refusal is a key asked for, which names the stray tags. A run that fails with
 *  nothing is held to no key, as `CommandDef`'s empty `exits` holds it to none. */
type ExitsNamed<E extends Tagged, XS> = [E] extends [never]
  ? unknown
  : [Exclude<keyof XS, E["_tag"]>] extends [never]
    ? unknown
    : {
        readonly exits: {
          readonly "a key of exits names no error its run fails with": Exclude<keyof XS, E["_tag"]>;
        };
      };

/** A command, as written: its input, output, codes, run and views.
 *
 *  `retiredOptions`, each option the
 *  command once took with the sentence the runner refuses it with; and `handsOver`, the exit of
 *  the process the command handed the terminal to, which the runner exits with without `--json`
 *  (a command declaring it declares `prompts`).
 *
 *  A command defined so expects nothing of the
 *  program's preflight (its `P` is `unknown`). `defineCommand.expecting<P>()` answers this very
 *  function with `P` fixed, for a command whose run reads the preflight's value as a `P`:
 *  `const defineHomeCommand = defineCommand.expecting<Home>();`. A program holding such a command
 *  declares a preflight that succeeds with a `P`, else `defineProgram` refuses it by its types. */
export const defineCommand = Object.assign(expecting<unknown>(), { expecting });

/** Commands under one word, `<program> <group> <command>`: the group's summary is what the
 *  program's help says of the word.
 *
 *  A group holds groups beside its commands,
 *  in the order declared.
 *
 *  `help` and `examples`, shown in
 *  the group's help before its commands and written as its `long_help` and `example` nodes.
 *
 *  `manual`, the group's manual entry in the reference, written as its `help_md` in the usage spec
 *  and never shown by the terminal.
 *
 *  `retired`, each word with the sentence
 *  that names its replacement, which the runner refuses the word with.
 *
 *  The group expects of the program's preflight
 *  what all its commands expect together (`Expected`), and declares the codes they declare
 *  together (`CodesOf`): an entry is taken with any codes, so that each stands among the group's,
 *  which `CodesOf` reads from the entries as given. */
export function defineGroup<
  const C extends readonly (Command<any, any, any> | Group<any, any, any>)[],
>(group: {
  readonly name: string;
  readonly summary: string;
  readonly help?: string;
  readonly manual?: string;
  readonly examples?: readonly string[];
  readonly retired?: Readonly<Record<string, string>>;
  readonly commands: C;
}): Group<Services<C[number]>, Expected<C[number]>, CodesOf<C[number]>> {
  return group;
}

/** What an entry, a command or a group,
 *  expects of the program's preflight; for a union of entries, what they expect together, the
 *  intersection of each one's (`unknown` when none expects anything). The function types put each
 *  in an argument's place, so that the inference over their union answers the intersection. */
type Expected<C> = (
  C extends Group<any, infer P>
    ? (handed: P) => void
    : C extends CommandDef<any, any, any, any, any, infer P>
      ? (handed: P) => void
      : never
) extends (handed: infer Q) => void
  ? Q
  : never;

/** `unknown` when the program's preflight value
 *  `P` is what every command `C` expects of it, else the key that names the refusal. A program
 *  without a preflight answers `undefined`, which a command expecting a value does not take. */
type Handed<C, P> = [P] extends [Expected<C>]
  ? unknown
  : {
      readonly preflight: "a command expects a value of the program's preflight that it does not answer";
    };

const isGroup = (entry: Command<any> | Group<any>): entry is Group<any> => "commands" in entry;

/** Each command of `entries`, in the order declared, a command of a group carrying its grouping:
 *  the group's name and summary, and the group it stands in when it is nested. */
function flatten(
  entries: readonly (Command<any> | Group<any>)[],
  parent: Grouping | undefined,
): readonly Command<any>[] {
  return entries.flatMap((entry): readonly Command<any>[] => {
    if (!isGroup(entry)) {
      return parent === undefined ? [entry] : [{ ...entry, group: parent }];
    }
    // The gains' keys are present only when declared, so a library grouping stays as it was.
    const grouping: Grouping = {
      name: entry.name,
      summary: entry.summary,
      ...(entry.help === undefined ? {} : { help: entry.help }),
      ...(entry.manual === undefined ? {} : { manual: entry.manual }),
      ...(entry.examples === undefined ? {} : { examples: entry.examples }),
      ...(entry.retired === undefined ? {} : { retired: entry.retired }),
      ...(parent === undefined ? {} : { parent }),
    };
    return flatten(entry.commands, grouping);
  });
}

/** The program's variables as its hooks read
 *  them, the decoded type of its `env` struct when the struct says one, else any record. */
type VariablesOf<S extends StructContract> = unknown extends S["Type"]
  ? Readonly<Record<string, unknown>>
  : Readonly<Record<string, unknown>> & S["Type"];

/** A program: its commands and groups, in the order declared. A group's commands are listed
 *  where the group stands, each carrying its group; a nested group's, its chain of groups.
 *
 *  `S`, the contract of `env`'s struct, types
 *  the variables the guard, the notice and the preflight are handed.
 *
 *  `P`, the value the preflight succeeds with
 *  (`undefined` without a preflight), which the runner hands each command's run. The program is
 *  refused by its types, on its `preflight` key, when one of its commands expects a value `P` is
 *  not (`defineCommand.expecting`). */
export function defineProgram<
  const C extends readonly (Command<any> | Group<any>)[],
  S extends StructContract = StructContract,
  P = undefined,
>(program: ProgramDeclared<C, S, P> & Handed<C[number], P>): Program<Services<C[number]>, P> {
  // The hooks read the variables as `env`'s struct decodes them, which is the very record the
  // runner hands them: they are the program's hooks as declared. A program of commands alone is
  // answered as it is given.
  if (ofCommandsAlone(program)) {
    return program;
  }
  return { ...program, commands: flatten(program.commands, undefined) };
}

/** Whether a program declares commands alone, no group. */
function ofCommandsAlone<
  T extends { readonly commands: readonly (Command<unknown> | Group<unknown>)[] },
>(
  program: T,
): program is T & {
  readonly commands: readonly Exclude<T["commands"][number], Group<unknown>>[];
} {
  return !program.commands.some(isGroup);
}

/** A program as `defineProgram` is handed it, its hooks reading the variables typed by `S`. */
interface ProgramDeclared<
  C extends readonly (Command<any> | Group<any>)[],
  S extends StructContract,
  P,
> {
  readonly name: string;
  readonly version: string;
  /** Gain (root help): the program's summary, under root help's usage line and as `about`. */
  readonly summary?: string;
  /** Gain (the usage header): the program's licence. */
  readonly license?: string;
  /** Gain (the version's short form): `V` declares `-V, --version`. */
  readonly versionAlias?: string;
  /** Gain (the root's help command): `help [command]`. */
  readonly helpCommand?: true;
  /** Gain (the program's guard): asked on the located command before its sources are decoded. */
  readonly guard?: (
    call: GuardedCall & { readonly env: VariablesOf<S> },
  ) => GuardRefusal | undefined;
  /** Gain (the program's notice): one stderr text once the program's preflight holds. */
  readonly notice?: (call: GuardedCall & { readonly env: VariablesOf<S> }) => string | undefined;
  readonly exits: ProgramExits;
  /** A short label for 0 and for every code its commands declare, each asked by the types; a code
   *  no command declares may be labelled too. */
  readonly exitLabels: Readonly<Record<0 | CodesOf<C[number]>, string>> &
    Readonly<Record<number, string>>;
  readonly commands: C;
  readonly usage?: ProgramUsage;
  readonly options?: Source<StructContract>;
  readonly refusalHint?: string;
  /** Gain (the program's variables): decoded once from the `Io`, before the guard. */
  readonly env?: ProgramEnv<S>;
  /** Gain (the program's preflight): after the command's sources, before the notice; what it
   *  succeeds with is each command's `RunContext.preflight`. */
  readonly preflight?: (
    call: PreflightCall & { readonly env: VariablesOf<S> },
  ) => Effect.Effect<P, PreflightRefused, Services<C[number]>>;
  /** Gain (free commands): the commands that decode no program variable. */
  readonly envFree?: readonly (readonly string[])[];
}

/** The document a command answers: its bytes, its format (its `$schema` URL, none unless said)
 *  and the files written beside it (none unless said). */
export function document(
  bytes: Uint8Array | string,
  options: {
    readonly format?: string | null;
    readonly written?: readonly Written[];
  } = {},
): Document {
  return {
    bytes,
    format: options.format ?? null,
    written: options.written ?? [],
  };
}

/** The output contract of a command that answers a document of a format that names itself: an
 *  object whose `$schema` is required. Spread `DocumentOutput.fields` into a `Schema.Struct` to
 *  say the rest. */
export const DocumentOutput: Schema.Struct<{
  readonly $schema: typeof Schema.String;
}> = Schema.Struct({ $schema: Schema.String }).annotate({
  description: "A document of the format its $schema names.",
});
