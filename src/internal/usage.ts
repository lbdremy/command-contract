import type * as Schema from "effect/Schema";
import { stdinFlagUsage } from "./catalogue.ts";
import type { Command, Grouping, Inputs, Program, Source, Topic } from "../contracts/command.ts";
import { argShapes, exitCodesOf, flagShapes, fullName, stdinFlagHelp } from "./shapes.ts";
import type { FlagShape, LabelledExitCode } from "./shapes.ts";
import { OPTION_HELP } from "../contracts/reserved-options.ts";
import { misdeclaredText } from "./misdeclared-text.ts";

const KEYWORDS = new Set(["true", "false", "null", "inf", "-inf", "nan"]);

/** A KDL string: always quoted, with the escapes KDL 2 reads. */
function quoted(text: string): string {
  let out = '"';
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (char === "\\") {
      out += String.raw`\\`;
    } else if (char === '"') {
      out += String.raw`\"`;
    } else if (char === "\n") {
      out += String.raw`\n`;
    } else if (char === "\r") {
      out += String.raw`\r`;
    } else if (char === "\t") {
      out += String.raw`\t`;
    } else if (code < 0x20 || code === 0x7f) {
      out += `\\u{${code.toString(16)}}`;
    } else {
      out += char;
    }
  }
  return `${out}"`;
}

/** A KDL word: bare when KDL reads it as an identifier, else quoted. */
function word(text: string): string {
  return /^[A-Za-z_][A-Za-z0-9_.-]*$/u.test(text) && !KEYWORDS.has(text) ? text : quoted(text);
}

/** A flag's or argument's usage, bare when KDL reads it as one word (`--json`, `<id>`), else
 *  quoted (`"--mode <mode>"`, `"[note]"`). */
const usageOf = (text: string): string =>
  /^(?:--?[A-Za-z][A-Za-z0-9-]*|<[A-Za-z0-9_.-]+>)$/u.test(text) ? text : quoted(text);

/** `key="value"` for a value, nothing for none. */
const property = (key: string, value: string | undefined): string =>
  value === undefined ? "" : ` ${key}=${quoted(value)}`;

const INDENT = "    ";

/** A node with its properties, and its children when it has any. */
function node(depth: number, head: string, children: readonly string[] = []): readonly string[] {
  const pad = INDENT.repeat(depth);
  return children.length === 0 ? [`${pad}${head}`] : [`${pad}${head} {`, ...children, `${pad}}`];
}

/** The `choices` child node of a flag or an argument. */
const choicesNode = (depth: number, choices: readonly string[] | undefined): readonly string[] =>
  choices === undefined
    ? []
    : [`${INDENT.repeat(depth)}choices ${choices.map((choice) => word(choice)).join(" ")}`];

/** An option's usage: `names`, then its value's name, in brackets when the value may be left
 *  out; `names` alone for a switch. */
export function flagUsage(names: string, flag: FlagShape): string {
  if (flag.switch) {
    return names;
  }
  return flag.valueOptional ? `${names} [${flag.valueName}]` : `${names} <${flag.valueName}>`;
}

/** One option's node; `global` for a program-wide option. */
function optionNode(flag: FlagShape, depth: number, global: boolean): readonly string[] {
  // Gain (a short alias): `--yes -y`, as usage writes a flag's short form after its long one.
  const names = flag.alias === undefined ? `--${flag.option}` : `--${flag.option} -${flag.alias}`;
  // Gain (an option with an optional value): `--hold [selection]`.
  const usage = flagUsage(names, flag);
  // Gain (flags backed by a variable): the variable as the flag's `env`, before its help, and the
  // note of its default after its help.
  return node(
    depth,
    `flag ${usageOf(usage)}${flag.repeatable ? " var=#true" : ""}${global ? " global=#true" : ""}${property("env", flag.env)}${property("help", withDefaultNote(flag.help, flag.defaultNote))}${property("default", flag.default)}${
      flag.optional || flag.switch ? "" : " required=#true"
    }`,
    choicesNode(depth + 1, flag.choices),
  );
}

/** A help, then `(default: <note>)` when
 *  a note is given. */
const withDefaultNote = (help: string | undefined, note: string | undefined): string | undefined =>
  note === undefined
    ? help
    : [help, `(default: ${note})`].filter((part) => part !== undefined).join(" ");

/** The variables a command reads beside its flags: the fields of the command's own `env` that back
 *  none of its flags, in declared order, each with its description. */
export function unbackedVariables(inputs: Inputs): readonly FlagShape[] {
  if (inputs.env === undefined) {
    return [];
  }
  const backing = new Set(
    (inputs.flags === undefined ? [] : flagShapes(inputs.flags.contract)).map((flag) => flag.env),
  );
  return flagShapes(inputs.env.contract).filter((field) => !backing.has(field.field));
}

function stdinNode(stdin: Source<Schema.Top>, depth: number): readonly string[] {
  const flag = stdin.flag;
  if (flag === undefined) {
    return [];
  }
  const usage =
    stdin.valueRequired === true ? (stdinFlagUsage(stdin) ?? `--${flag}`) : `--${flag} [path]`;
  const help =
    stdinFlagHelp(stdin.contract) ??
    (stdin.valueRequired === true ? OPTION_HELP.stdinValue(flag) : OPTION_HELP.stdin(flag));
  return node(
    depth,
    `flag ${usageOf(usage)}${property("help", help)}${stdin.required === true ? " required=#true" : ""}`,
  );
}

function flagNodes(command: Command<unknown>, depth: number, listsJsonSchema: boolean): string[] {
  const inputs: Inputs = command.input;
  const lines: string[] = [];
  const flags = inputs.flags === undefined ? [] : flagShapes(inputs.flags.contract);
  for (const flag of flags) {
    lines.push(...optionNode(flag, depth, false));
  }
  if (inputs.stdin !== undefined) {
    lines.push(...stdinNode(inputs.stdin, depth));
  }
  if (command.writesDocument === true) {
    lines.push(
      ...node(depth, `flag ${usageOf("--out <path>")}${property("help", OPTION_HELP.out)}`),
    );
  }
  lines.push(...node(depth, `flag --json${property("help", OPTION_HELP.json)}`));
  if (listsJsonSchema) {
    lines.push(...node(depth, `flag --json-schema${property("help", OPTION_HELP.jsonSchema)}`));
  }
  return lines;
}

function argNodes(command: Command<unknown>, depth: number): string[] {
  const inputs: Inputs = command.input;
  const args = inputs.args === undefined ? [] : argShapes(inputs.args.contract);
  // Gain (variadic arguments): `<plan>...` or `[path]...`, as usage writes one.
  return args.flatMap((arg) =>
    node(
      depth,
      `arg ${usageOf(`${arg.optional ? `[${arg.name}]` : `<${arg.name}>`}${arg.variadic ? "..." : ""}`)}${property("help", arg.help)}${property(
        "default",
        arg.default,
      )}`,
      choicesNode(depth + 1, arg.choices),
    ),
  );
}

/** The `example` child nodes of a command or a group. */
const exampleNodes = (depth: number, examples: readonly string[] | undefined): readonly string[] =>
  (examples ?? []).flatMap((each) => node(depth, `example ${quoted(each)}`));

/** One `exit_code <code> "<label>"` node per code, in the order given. */
const exitCodeNodes = (depth: number, codes: readonly LabelledExitCode[]): readonly string[] =>
  codes.flatMap(({ code, label }) => node(depth, `exit_code ${code} ${quoted(label)}`));

/** What follows a command's help or manual entry in the usage spec: each topic in full under a
 *  Markdown heading of its name (`### <topic>`, below the command's own heading in the reference). */
function tailOf(command: Command<unknown>): readonly string[] {
  const topics: readonly Topic[] = command.topics ?? [];
  return topics.map((topic) => `### ${topic.name}\n\n${topic.text}`);
}

/** A command's `long_help`: its short help (its help, or its summary when it has none), then its
 *  tail, all separated by blank lines; its help alone when the tail is empty. */
function longHelpOf(
  help: string | undefined,
  summary: string,
  tail: readonly string[],
): string | undefined {
  if (tail.length === 0) {
    return help;
  }
  // A long help replaces the summary where a reader of the spec shows one: a command with no help
  // of its own opens with its summary.
  return [help ?? summary, ...tail].join("\n\n");
}

/** A command's `help_md`: its manual entry, then the tail `long_help` carries, all separated by
 *  blank lines; nothing for a command without a manual entry. */
function helpMdOf(manual: string | undefined, tail: readonly string[]): string | undefined {
  return manual === undefined ? undefined : [manual, ...tail].join("\n\n");
}

/** A command's block: its summary, long help and `help_md` as properties, then the variables it
 *  reads beside its flags', its examples, its options and its positionals. */
function commandNode(command: Command<unknown>, depth: number, writing: Writing): string[] {
  const examples = exampleNodes(depth + 1, command.examples);
  // The variables a command reads beside its flags: usage 7.5.0 has a per-command `env` node,
  // documentation only, so each is one `env "NAME" help="<description>"` node, with its field's
  // `defaultNote` as `default_note` when it declares one. A flag's variable stays the flag's `env`.
  const variables = unbackedVariables(command.input);
  const tail = tailOf(command);
  const codes = exitCodesOf(writing, command);
  return [
    ...node(
      depth,
      `cmd ${word(command.name)}${property("help", command.summary)}${property("long_help", longHelpOf(command.help, command.summary, tail))}${property("help_md", helpMdOf(command.manual, tail))}`,
      [
        ...variables.flatMap((field) =>
          node(
            depth + 1,
            `env ${quoted(field.field)}${property("help", field.help)}${property("default_note", field.defaultNote)}`,
          ),
        ),
        ...examples,
        ...flagNodes(command, depth + 1, writing.listsJsonSchema),
        ...argNodes(command, depth + 1),
        ...exitCodeNodes(depth + 1, codes ?? []),
      ],
    ),
  ];
}

/** A command's chain of groups, outermost first. */
function chainOf(command: Command<unknown>): readonly Grouping[] {
  const chain: Grouping[] = [];
  for (let group = command.group; group !== undefined; group = group.parent) {
    chain.unshift(group);
  }
  return chain;
}

/** A command, or a group with what it holds, in the order first declared. */
type Entry =
  | { readonly kind: "command"; readonly command: Command<unknown> }
  | {
      readonly kind: "group";
      readonly group: Grouping;
      readonly entries: Entry[];
    };

/** The program's commands as the tree of groups they were declared in. */
function treeOf(commands: readonly Command<unknown>[]): readonly Entry[] {
  const root: Entry[] = [];
  for (const command of commands) {
    let level = root;
    for (const group of chainOf(command)) {
      let found = level
        .filter((entry) => entry.kind === "group")
        .find((entry) => entry.group.name === group.name);
      if (found === undefined) {
        found = { kind: "group", group, entries: [] };
        level.push(found);
      }
      level = found.entries;
    }
    level.push({ kind: "command", command });
  }
  return root;
}

/** A group's block: its summary, long help (gain) and `help_md`, its examples (gain), then its
 *  commands. */
function entryNode(entry: Entry, depth: number, writing: Writing): readonly string[] {
  if (entry.kind === "command") {
    return commandNode(entry.command, depth, writing);
  }
  const { group } = entry;
  return node(
    depth,
    `cmd ${word(group.name)}${property("help", group.summary)}${property("long_help", group.help)}${property("help_md", group.manual)}${
      writing.plainGroups ? "" : " subcommand_required=#true"
    }`,
    [
      ...exampleNodes(depth + 1, group.examples),
      ...entry.entries.flatMap((each) => entryNode(each, depth + 1, writing)),
    ],
  );
}

/** The help command's word. */
const HELP_WORD = "help";

/** A command or a group of the help command's tree, by its full name, with a command's topics. */
interface HelpEntry {
  readonly words: readonly string[];
  readonly topics: readonly Topic[];
  readonly entries: HelpEntry[];
}

/** The commands that declare topics, under their groups, in program order. */
function helpEntriesOf(commands: readonly Command<unknown>[]): HelpEntry[] {
  const root: HelpEntry[] = [];
  for (const command of commands) {
    const topics = command.topics ?? [];
    if (topics.length === 0) {
      continue;
    }
    let level = root;
    const words: string[] = [];
    for (const group of chainOf(command)) {
      words.push(group.name);
      let found = level.find((entry) => entry.words.join(" ") === words.join(" "));
      if (found === undefined) {
        found = { words: [...words], topics: [], entries: [] };
        level.push(found);
      }
      level = found.entries;
    }
    level.push({ words: fullName(command), topics, entries: [] });
  }
  return root;
}

/** One entry of the help command's tree: a group that holds commands with topics, or a command
 *  whose topics complete its `[topic]` argument. */
function helpEntryLines(programName: string, entry: HelpEntry, depth: number): readonly string[] {
  const name = `${programName} ${entry.words.join(" ")}`;
  const help =
    entry.topics.length === 0
      ? `The commands of ${name} that have topics`
      : `Print the help of ${name}, or one of its topics`;
  return node(depth, `cmd ${word(entry.words.at(-1) ?? "")}${property("help", help)}`, [
    ...entry.entries.flatMap((each) => helpEntryLines(programName, each, depth + 1)),
    ...(entry.topics.length === 0
      ? []
      : node(
          depth + 1,
          `arg ${usageOf("[topic]")}${property("help", "The topic to print")}`,
          choicesNode(
            depth + 2,
            entry.topics.map((topic) => topic.name),
          ),
        )),
  ]);
}

/** The help command's tree, for completion — a `cmd help`
 *  node holding, for each command that declares topics, a `cmd` node per word of its full name,
 *  the last with an optional `[topic]` argument whose choices are its topic names. Nothing when
 *  the program has no help command (or a command of its own named `help`) or no command declares
 *  a topic. */
function helpTreeNode(program: Program<unknown>): readonly string[] {
  const helped =
    program.helpCommand === true &&
    !program.commands.some((command) => fullName(command)[0] === HELP_WORD);
  const root = helped ? helpEntriesOf(program.commands) : [];
  if (root.length === 0) {
    return [];
  }
  return node(
    0,
    `cmd ${HELP_WORD}${property("help", "Print the help of a command, or one of its topics")}`,
    root.flatMap((entry) => helpEntryLines(program.name, entry, 1)),
  );
}

/** How the spec writes commands and groups: where it lists `--json-schema`, and whether a group
 *  says it needs a subcommand (gain, plain groups). */
interface Writing {
  readonly listsJsonSchema: boolean;
  readonly exitLabels?: Readonly<Record<number, string>>;
  readonly plainGroups: boolean;
}

/** One top-level `complete` node per distinct identifier
 *  whose element declares a completer, in declaration order. */
function completeNodes(program: Program<unknown>): readonly string[] {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const command of program.commands) {
    const inputs: Inputs = command.input;
    if (inputs.args === undefined) {
      continue;
    }
    for (const arg of argShapes(inputs.args.contract)) {
      if (arg.completer === undefined || seen.has(arg.name)) {
        continue;
      }
      seen.add(arg.name);
      lines.push(
        `complete ${quoted(arg.name)}${property("run", arg.completer.run)}${
          arg.completer.descriptions ? " descriptions=#true" : ""
        }`,
      );
    }
  }
  return lines;
}

/** The program's own flags: its usage flag (gain) or the library's hidden `--usage-spec`, its
 *  `--json-schema`, and its options (gain), global. */
function programFlags(program: Program<unknown>, listsJsonSchema: boolean): readonly string[] {
  const lines: string[] = [];
  const usage = program.usage;
  if (usage === undefined) {
    lines.push("flag --usage-spec hide=#true");
  } else {
    // Gain (the usage flags' help): the program's own sentences and default, else the library's.
    // Gain (global usage flags): declared global when the program's edge reads them anywhere.
    const global = usage.global === true ? " global=#true" : "";
    lines.push(
      `flag ${usageOf(`--${usage.flag}`)}${global}${property("help", usage.help ?? OPTION_HELP.usage)}`,
    );
    if (usage.format !== undefined) {
      lines.push(
        `flag ${usageOf(`--${usage.format} <format>`)}${global}${property("help", usage.formatHelp ?? OPTION_HELP.usageFormat)}${property("default", usage.formatDefault ?? "kdl")}`,
      );
    }
  }
  lines.push(
    listsJsonSchema
      ? `flag --json-schema${property("help", OPTION_HELP.programJsonSchema)}`
      : `flag --json-schema global=#true${property("help", OPTION_HELP.anyJsonSchema)}`,
  );
  if (program.options !== undefined) {
    for (const flag of flagShapes(program.options.contract)) {
      lines.push(...optionNode(flag, 0, true));
    }
  }
  return lines;
}

/** The runner's two codes, as two root `exit_code` nodes, after the root's `about`. */
const exitsNodes = (program: Program<unknown>): readonly string[] => [
  `exit_code ${program.exits.refused} ${quoted("refused: an unknown command, an undeclared argument or option, an input that does not decode")}`,
  `exit_code ${program.exits.defect} ${quoted("defect: what no command declared, a bug")}`,
];

/** One root `config` node holding a prop per
 *  variable, read only from the environment (`scope="env"`), with its description and its default
 *  note; nothing for a program that declares none. */
function configNode(program: Program<unknown>): readonly string[] {
  const env = program.env;
  if (env === undefined) {
    return [];
  }
  const props = flagShapes(env.source.contract).flatMap((field) => {
    const declared = env.variables[field.field];
    return node(
      1,
      `prop ${word(declared?.prop ?? field.field.toLowerCase())} scope="env"${property("help", field.help)}${property("default_note", declared?.defaultNote)}`,
      [`${INDENT.repeat(2)}env ${quoted(field.field)}`],
    );
  });
  return props.length === 0 ? [] : node(0, "config", props);
}

/** The program's usage spec, in KDL, the format `usage` reads (clap_usage writes the same): the
 *  program's name, binary and version, then each command with its summary, long help, manual entry
 *  (`help_md`, when declared), examples,
 *  options (`--json` and `--json-schema` on every one) and positionals by name; a group is a
 *  command that needs a subcommand and holds its commands. Written from the definitions alone.
 *
 *  The program's `refused` and `defect` codes as two root `exit_code` nodes after its `about`, a
 *  command's codes as its last `exit_code` children, the program's usage flag, `--json-schema`
 *  listed once at the root when the program says so, its options as global flags, the arguments'
 *  completers as `complete` nodes, groups nested in groups, the root's `license`,
 *  `min_usage_version` and `about` after its version, the usage flags' own help and default, and
 *  groups written plain, without `subcommand_required`.
 *
 *  It throws an `Error` for a program whose topic or manual entry is misdeclared, with the sentence
 *  the runner stops that program with. */
export function usageSpec(program: Program<unknown>): string {
  const misdeclared = misdeclaredText(program);
  if (misdeclared !== undefined) {
    throw new Error(misdeclared);
  }
  const listsJsonSchema = (program.usage?.jsonSchema ?? "every-command") === "every-command";
  const writing: Writing = {
    listsJsonSchema,
    plainGroups: program.usage?.groups === "plain",
    ...(program.exitLabels === undefined ? {} : { exitLabels: program.exitLabels }),
  };
  const minUsageVersion = program.usage?.minUsageVersion;
  const lines: string[] = [
    `name ${word(program.name)}`,
    `bin ${word(program.name)}`,
    `version ${quoted(program.version)}`,
    // Gain (the usage header): in the order usage's own specs write them.
    ...(program.license === undefined ? [] : [`license ${quoted(program.license)}`]),
    ...(minUsageVersion === undefined ? [] : [`min_usage_version ${quoted(minUsageVersion)}`]),
    ...(program.summary === undefined ? [] : [`about ${quoted(program.summary)}`]),
    ...exitsNodes(program),
    ...configNode(program),
    ...programFlags(program, listsJsonSchema),
    ...completeNodes(program),
    ...treeOf(program.commands).flatMap((entry) => entryNode(entry, 0, writing)),
    ...helpTreeNode(program),
  ];
  return `${lines.join("\n")}\n`;
}
