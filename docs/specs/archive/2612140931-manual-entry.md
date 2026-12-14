---
status: Completed
date: 2026-12-14
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
approved:
  date: 2026-12-14
  baseline: 188d64a
---
# A command's manual entry, written by hand, as its help_md

## 1. Context

A command declares three texts today: its `summary` (the line a list of commands shows), its `help` (what `--help` prints after the summary), and its `topics` (the long help by topic, printed one at a time by `<program> help <command> <topic>`), beside its `examples`. A group declares a `summary`, a `help` and `examples`.

The usage spec, printed by `--usage-spec` (or the program's usage flag), writes them on each `cmd` node: `help` from the summary, `long_help` from the help — or the summary when the command has none — followed, when the program labels its codes, by an `Exit codes:` Markdown list, then by each topic in full under `### <name>`, separated by blank lines; one `example` node per example. A group's node carries `help` from its summary and `long_help` from its help. For a command with a help, an example and labelled exit codes the spec holds today:

    cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" {
        example "site build --out public"
        flag "--out <out>" help="Where to write the pages"

usage 7.5.0, the version the repository pins, reads a third text on a `cmd` node: `help_md`. Its Markdown generator writes `help_md` as the entry's text, where the long help would be, and falls back to `long_help`, then to `help`, when there is none. Its man page ignores `help_md` and prints the long help. usage also reads `help_md` on a flag or an argument (its line in the entry's list), and `before_help_md` / `after_help_md` on a command (above its usage line, after its flags).

A definition the runner cannot write stops the program before anything runs, with the program's `defect` code and a line naming the command: a topic with no text is one such case. The conformance suite holds a runner in another language to the same usage spec, case by case, under ids that are never edited once released.

Ground read:

- `docs/briefs/manual-entry.md` — The brief: the three texts of a command, usage's fields as 7.5.0 renders them, what is settled and what is open.
- `src/contracts/command.ts` — CommandDef's texts today: summary, help, examples, topics; Grouping's summary, help, examples.
- `src/internal/usage.ts` — How the spec writes a command (help from the summary, long_help from longHelpOf: help or summary, then the Exit codes list, then each topic under ### <name>) and a group (help, long_help, example nodes); the KDL quoting every string goes through.
- `src/internal/define.ts` — defineGroup's declared fields: name, summary, help, examples, retired, commands.
- `src/internal/runner/run.ts` — topicsMisdeclared and its neighbours: a misdeclared definition stops the program with the defect code and a line naming the command, e.g. `error: <command> declares the topic '<name>' with no text`.
- `src/internal/conformance/cases.ts` — usage.from-definitions checks a group's header line byte for byte; usage.command-env and usage.command-env-undescribed show the shape of a usage case and of a misdeclaration case.
- `docs/briefs/exit-codes-in-the-spec.md` — The next item: exit codes as exit_code nodes; it decides whether the Exit codes list leaves long_help.
- `docs/roadmap.md` — manual-entry is the first item of the queue, through a spec.
- `README.md` — Says a manual is generated from the usage spec printed by --usage-spec.

## 2. Problem

The library writes no `help_md`, so every program's reference — usage's Markdown generated from the spec — is its `--help` text printed again. A help is written for someone at the terminal in the middle of a task: short, standing alone, without the context or the reasons a reader of the reference wants before or after using the command. GNU's coding standards call compiling a manual from the help strings "a fundamental mistake" for that reason. A program author who wants a reference that reads as a manual has no place to write it: the only way today is to lengthen the help, which makes `--help` worse for the person at the terminal.

## 3. Product goal

A command, and a group, can declare a manual entry: a Markdown text written by hand for the reference. The usage spec writes it as the node's `help_md`, so the reference generated from the spec reads as a manual, while `--help`, `-h`, the topics and the man page print what they print today. A command or group that declares none gets exactly the spec it gets today.

> The manual entry is the author's own text for the reference: the library writes it where usage reads it, never derives it, and never shows it at the terminal.

## 4. Terminology

- **manual entry** — A Markdown text a command or a group declares for the reference, written by hand. Distinct from its summary (a list's line) and its help (what `--help` prints).
- **reference** — A program's Markdown documentation as usage generates it from the usage spec (`usage generate md`); never edited by hand.
- **long help** — The `long_help` the usage spec writes on a `cmd` node: for a command, its help (or summary), then its Exit codes list when the program labels its codes, then its topics; for a group, its help.
- **tail** — What a command's long help writes after its help: the Exit codes list (when the program labels its codes) and each topic under `### <name>`, separated by blank lines. Empty for a command with neither.
- **help_md** — usage's property on a `cmd` node holding the entry's Markdown text; its Markdown generator prefers it to `long_help`, its man page ignores it.

## 5. Functional requirements

### 5.1 A command's manual entry in the usage spec

WHEN a command declares a manual entry THE usage spec SHALL write a `help_md` property on the command's `cmd` node, after its `long_help` property.

### 5.2 The tail follows the manual entry

WHEN a command that declares a manual entry has a non-empty tail THE usage spec SHALL write its `help_md` as the manual entry, a blank line, then the tail exactly as its `long_help` writes it.

### 5.3 A group's manual entry in the usage spec

WHEN a group declares a manual entry THE usage spec SHALL write it as the `help_md` property of the group's `cmd` node, after its `long_help` property and before `subcommand_required`.

### 5.4 Written as declared

The usage spec shall write a manual entry's text as declared, unchanged, quoted with the same KDL escapes as every other string of the spec.

### 5.5 No manual entry, no help_md

The usage spec shall write no `help_md` on the node of a command or a group that declares no manual entry, so that node is byte for byte what the library writes today.

### 5.6 The terminal never shows the manual entry

The runner shall write no part of a manual entry in `-h`, `--help`, `<program> help <words>`, a topic's help, or the spec's `help` and `long_help` properties.

### 5.7 An empty manual entry stops the program

IF a command or a group declares a manual entry that is empty or only whitespace THEN the runner SHALL stop the program before any command runs, with the program's `defect` code and a line on stderr naming the command or group by its full name.

### 5.8 A runner in another language writes the same

The conformance suite shall hold new cases, under new ids, that check a runner writes a command's and a group's `help_md` as this spec states, writes none where none is declared, and stops the program on an empty manual entry.

## 6. Surface

### package: defineCommand({ manual }) — indicative

Summary: A command can declare its manual entry, a Markdown text for the reference, beside its summary and its help.

before:

    defineCommand({
      name: "build",
      summary: "Build the site",
      help: "Builds every page into out/, then checks the links.",
      examples: ["site build --out public"],
      ...
    })

after:

    defineCommand({
      name: "build",
      summary: "Build the site",
      help: "Builds every page into out/, then checks the links.",
      manual:
        "Writes every page of the site into `out/`, then follows each link.\n\n" +
        "A broken link fails the build, so a published site never points nowhere.",
      examples: ["site build --out public"],
      ...
    })

### package: defineGroup({ manual }) — indicative

Summary: A group can declare its manual entry, which the reference shows for the group in place of its help.

before:

    defineGroup({
      name: "site",
      summary: "Build and serve the site",
      help: "Commands that read the pages under src/.",
      commands: [build, serve],
    })

after:

    defineGroup({
      name: "site",
      summary: "Build and serve the site",
      help: "Commands that read the pages under src/.",
      manual: "The site commands read Markdown under `src/` and write HTML under `out/`.",
      commands: [build, serve],
    })

### file: the usage spec (--usage-spec) — normative

Summary: The usage spec carries each declared manual entry as `help_md`, so `usage generate md` writes the reference from it.

before:

    cmd site help="Build and serve the site" long_help="Commands that read the pages under src/." subcommand_required=#true {
        cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" {
            example "site build --out public"
            flag "--out <out>" help="Where to write the pages"

after:

    cmd site help="Build and serve the site" long_help="Commands that read the pages under src/." help_md="The site commands read Markdown under `src/` and write HTML under `out/`." subcommand_required=#true {
        cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" help_md="Writes every page of the site into `out/`, then follows each link.\n\nA broken link fails the build, so a published site never points nowhere.\n\nExit codes:\n\n- `0` built" {
            example "site build --out public"
            flag "--out <out>" help="Where to write the pages"

### cli: usage generate md — indicative

Summary: The reference generated from the spec opens each entry with the manual entry instead of the --help text.

before:

    ## `site build`

    - **Usage**: `site build [--out <out>] [--json] [--json-schema]`

    Builds every page into out/, then checks the links.

    Exit codes:

    - `0` built

after:

    ## `site build`

    - **Usage**: `site build [--out <out>] [--json] [--json-schema]`

    Writes every page of the site into `out/`, then follows each link.

    A broken link fails the build, so a published site never points nowhere.

    Exit codes:

    - `0` built

### cli: a program with an empty manual entry — indicative

Summary: A program whose command or group declares an empty manual entry stops before running anything and names it.

    $ site build
    error: site build declares a manual with no text
    $? = <the program's defect code>

## 7. Non-goals

- The exit codes as usage `exit_code` nodes, and whether the Exit codes list leaves `long_help` and `help_md`: that is `exit-codes-in-the-spec`.
- A manual text on a flag or an argument (usage's `help_md` on `flag` and `arg` nodes).
- `before_help_md` and `after_help_md`.
- Deriving a manual entry from the help, the summary or the topics when a command declares none: usage's own fallback stays.
- Any change to `--help`, `-h`, `<program> help`, the topics, the man page, the contracts catalogue or `--json-schema`.
- Validating the manual entry's Markdown beyond its being non-empty.
- Pages that explain several commands at once: they are documentation pages, not reference entries.
- Writing the manual entries of phax's and holdline's commands.

## 8. Acceptance criteria

### A command's manual entry is its help_md

Given a program whose command `build` declares a help "Builds every page." and a manual entry "Writes every page of the site.", with no labelled exit codes and no topics, when `--usage-spec` runs, then the `cmd build` node's header line is `cmd build help="Build the site" long_help="Builds every page." help_md="Writes every page of the site." {`, and it exits 0 with nothing on stderr. (refs §5.1, §5.4)

### The exit codes and topics follow the manual entry

Given a program that labels its codes, and a command `build` declaring a help, a manual entry "Writes the site." and a topic `links` with text "Every link is followed.", when `--usage-spec` runs, then the node's `help_md` decodes to "Writes the site.\n\nExit codes:\n\n- `0` <label>\n\n### links\n\nEvery link is followed.", the same text as its `long_help` with the help replaced by the manual entry. (refs §5.2)

### A group's manual entry is its help_md

Given a group `site` declaring a summary, a help and a manual entry "The site commands.", when `--usage-spec` runs, then the group's header line is `cmd site help="<summary>" long_help="<help>" help_md="The site commands." subcommand_required=#true {`. (refs §5.3)

### The manual entry is written as declared

Given a command whose manual entry holds Markdown with backticks, a double quote, a backslash, a tab and two paragraphs, when `--usage-spec` runs and its `help_md` is read back as a KDL string, then the value read back equals the declared manual entry character for character. (refs §5.4)

### No manual entry, the spec of today

Given a program none of whose commands and groups declares a manual entry, when `--usage-spec` runs, then the spec holds no `help_md` and is byte for byte the spec the library wrote before the change. (refs §5.5)

### The terminal never prints the manual entry

Given a program with `helpCommand`, whose command `build` declares a manual entry, a help and a topic, in a group that declares a manual entry, when `build --help`, `build -h`, `help build`, `help build <topic>` and the group alone with `--help` run, then no output on stdout or stderr contains the text of either manual entry, and each output equals the one the same program writes without manual entries. (refs §5.6)

### The spec's help and long_help ignore the manual entry

Given a command declaring a help and a manual entry, when `--usage-spec` runs, then its `help` and `long_help` properties are those the same command writes without a manual entry. (refs §5.6)

### An empty manual entry on a command stops the program

Given a program with a command `ok` and a command `bare` whose manual entry is "", or " \t\n", when `ok` is called, then the call exits the program's `defect` code, stderr names `bare`, and `ok` never runs. (refs §5.7)

### An empty manual entry on a group stops the program

Given a program with a command `ok` and a group `site` whose manual entry is only whitespace, when `ok` is called, then the call exits the program's `defect` code, stderr names `site`, and `ok` never runs. (refs §5.7)

### The suite holds a runner to the same help_md

Given the conformance suite after the change, when it runs against the package's own runner, then new cases (ids indicative: `usage.manual-entry`, `usage.manual-entry-empty`) check the command and group header lines of ac-cmd-help-md and ac-group-help-md byte for byte, the tail of ac-cmd-tail, the absence of `help_md` when none is declared, and the stop of ac-empty-command and ac-empty-group, and they pass; no released case is edited. (refs §5.8, §5.1, §5.3, §5.5, §5.7)

## 9. Open questions

None.

## 9b. Arbitrated questions

### q-name — What is the field called on a command and a group?

- manual — `manual`, what the text is for the reader — abandons: the one-to-one match with usage's name: a reader going from a definition to its spec must learn that `manual` is written as `help_md`
- help-md — `helpMd`, usage's name — abandons: saying what the text is for: the contract borrows one generator's spelling, and `helpMd` reads as "the help, in Markdown" — the very conflation of help and manual this change exists to undo

Recommendation: manual — The contract names a command's texts by their reader (`summary`, `help`, `topics`), not by where a tool writes them; the mapping to `help_md` is one line of the usage writer and one sentence of documentation, a loss paid once.

Decision: manual — by operator (Rémy Loubradou), 2026-12-14
Why: The contract names a command's texts by their reader (`summary`, `help`, `topics`), not by where a tool writes them; the mapping to `help_md` is one line of the usage writer and one sentence of documentation, a loss paid once. Advocate: The strongest case for help-md: a definition and the spec it produces would share one name, so an author who knows usage's `help_md` would find the field at once and learn nothing new. Principles: S1, S10, C5. Reversibility: costly. Revised: none.

### q-scope — Which elements declare a manual entry: commands only, commands and groups, or flags and arguments too?

- commands-and-groups — Commands and groups — abandons: a flag's or an argument's line in the reference stays its `--help` line
- commands-only — Commands only — abandons: a group's reference entry stays its `--help` text, so a program's reference opens each group with terminal prose
- every-element — Commands, groups, flags and arguments — abandons: a small contract: a flag's and an argument's help comes from its schema's `description`, so a manual text there needs a new schema annotation on every field, for a line that almost always reads the same in both places

Recommendation: commands-and-groups — A group is an entry of the reference like a command, and declares its help the same way, so its manual entry costs one field; a flag's line is short enough that the help serves the reference too, and its loss can be bought later without breaking anything.

Decision: commands-and-groups — by operator (Rémy Loubradou), 2026-12-14
Why: A group is an entry of the reference like a command, and declares its help the same way, so its manual entry costs one field; a flag's line is short enough that the help serves the reference too, and its loss can be bought later without breaking anything. Advocate: The strongest case for every-element: usage reads `help_md` on flags and arguments too, and only covering them lets the whole reference read as a manual, with no terminal line left in any list. Principles: S1, C5. Reversibility: cheap. Revised: none.

### q-placement — Does a command declare `before_help_md` and `after_help_md` beside its manual entry, or is one text enough?

- one-text — One text, written as `help_md` — abandons: placing prose above the usage line or after the flags list in the reference
- three-texts — Three texts: the manual entry, a text before, a text after — abandons: a contract free of one generator's layout: two more fields whose meaning is a position in usage's Markdown and that its man page ignores

Recommendation: one-text — The manual entry is one text the author reads top to bottom; positions around the flags list are layout of usage's generator, and adding them later is a new optional field, never a break.

Decision: one-text — by operator (Rémy Loubradou), 2026-12-14
Why: The manual entry is one text the author reads top to bottom; positions around the flags list are layout of usage's generator, and adding them later is a new optional field, never a break. Advocate: The strongest case for three-texts: a manual page often closes with remarks that only make sense after the flags are listed, and one text placed above them cannot say those where the reader needs them. Principles: S1, S5. Reversibility: cheap. Revised: none.

### q-tail — When a command declares a manual entry, do its Exit codes list and its topics follow it in `help_md`, given the reference no longer shows its `long_help`?

- tail-as-long-help — The manual entry, then the tail exactly as `long_help` writes it — abandons: a `help_md` that is wholly the author's text: the library adds the codes and the topics after it, and the author cannot place them elsewhere in the entry
- manual-alone — The manual entry alone — abandons: the topics and the exit codes of every command that declares a manual entry leave its reference, unless the author restates them by hand, where they drift from what `--help` prints
- manual-plus-topics — The manual entry, then the topics, without the exit codes — abandons: the exit codes in the reference of every command that declares a manual entry, until `exit-codes-in-the-spec` writes them as nodes

Recommendation: tail-as-long-help — Adding a manual entry must not take anything out of the reference; the topics are already long-form text, not the terse help GNU warns against, and the Exit codes list is the library's own data. `exit-codes-in-the-spec` then removes the list from both properties in one step.

Decision: tail-as-long-help — by operator (Rémy Loubradou), 2026-12-14
Why: Adding a manual entry must not take anything out of the reference; the topics are already long-form text, not the terse help GNU warns against, and the Exit codes list is the library's own data. `exit-codes-in-the-spec` then removes the list from both properties in one step. Advocate: The strongest case for manual-alone: the entry is written by hand and should be exactly what its author wrote, with nothing the library appends and the author cannot move or reword. Principles: S1, C3, S4. Reversibility: costly. Revised: none.

### q-conformance — What must a runner in another language write for a conformance case to pass?

- exact-line — The `cmd` node's header line byte for byte: `help`, `long_help`, `help_md`, then `subcommand_required` for a group — abandons: a runner's freedom to order a node's properties as it likes, which KDL itself does not constrain
- property-value — A `help_md` property whose decoded value matches — abandons: byte-for-byte equality of the two runners' specs, which the existing usage cases hold (a group's header line is checked exactly)

Recommendation: exact-line — The suite's promise is that two runners write the same spec; the existing cases check header lines exactly, and a fixed property order costs a second runner nothing.

Decision: exact-line — by operator (Rémy Loubradou), 2026-12-14
Why: The suite's promise is that two runners write the same spec; the existing cases check header lines exactly, and a fixed property order costs a second runner nothing. Advocate: The strongest case for property-value: KDL gives property order no meaning, so a byte-for-byte check can fail a runner whose spec every KDL reader reads identically. Principles: S1, C1, C2. Reversibility: costly. Revised: none.

## 10. Implementation-planning note

Settled:

- Written by hand, never derived: no `help_md` is written for a command or group without a manual entry, and usage's fallback stays.
- The manual entry is Markdown, as usage renders it; the library checks only that it is not empty.
- The reference stays generated from the spec, never edited.
- `--help`, `-h`, the help command, the topics, the man page, the catalogue and `--json-schema` are unchanged.
- The KDL a command or group writes (property name `help_md`, its place after `long_help`, before `subcommand_required`) is normative; the field's TypeScript name is indicative until q-name is decided.

Left open:

- The answers to q-name, q-scope, q-placement, q-tail and q-conformance; the requirements are written for each one's recommended option, and cmd-tail and group-help-md are rewritten or dropped if the decision differs.
- The exact wording of the empty-manual line, and the conformance case ids.
- How `exit-codes-in-the-spec` later treats the Exit codes list in `help_md`: that spec decides it for both properties.

Constraints:

- A released conformance case is never edited: the behaviour is checked by new cases.
- The contract stays free of the runner, and the conformance suite free of Node and of a test runner (src/package.test.ts).
- The empty-manual stop joins the program's existing misdeclaration checks, before any command runs, as the empty topic does.
- Code is done when `mise exec -- pnpm check:full` passes, with no baseline entry added and no disable comment.
- The change updates docs/roadmap.md, ticking `manual-entry`.
- The doc comments of the new fields say what the text is for, where the spec writes it, and that the terminal never shows it.

## 11. Docs page

Page: README.md, a section on a command's texts beside the paragraph on `--usage-spec`

Reader: A program author deciding what to write in a command's summary, help, topics and manual entry, and wanting the generated reference to read as a manual.

Example: const build = defineCommand({
  name: "build",
  summary: "Build the site",
  help: "Builds every page into out/, then checks the links.",
  manual:
    "Writes every page of the site into `out/`, then follows each link.\n\n" +
    "A broken link fails the build, so a published site never points nowhere.",
  ...
});

// site --usage-spec > site.usage.kdl
// usage generate md -f site.usage.kdl --out-file docs/reference.md
// docs/reference.md opens `site build` with the manual entry; `site build --help` prints the help.

## 12. Decision log

- 2026-12-14 q-name decided manual — operator (Rémy Loubradou)
- 2026-12-14 q-scope decided commands-and-groups — operator (Rémy Loubradou)
- 2026-12-14 q-placement decided one-text — operator (Rémy Loubradou)
- 2026-12-14 q-tail decided tail-as-long-help — operator (Rémy Loubradou)
- 2026-12-14 q-conformance decided exact-line — operator (Rémy Loubradou)
