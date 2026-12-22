---
status: Completed
date: 2026-12-14
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
approved:
  date: 2026-12-18
  baseline: 4b37cba
---
# A command's exit codes as exit_code nodes in the usage spec

## 1. Context

A program can label its exit codes with `exitLabels`. Every command then gets two things. Its `--help` ends with an `Exit codes:` block that lists 0 and every code from the command's `exits` and `verdicts`, each with its label. Its usage-spec node gets the same codes as a Markdown list (``- `0` the site was built``). Since `manual-entry`, that list sits in two properties: at the end of `long_help`, and, when the command declares a manual entry, in `help_md` after the entry and before the topics. A program with no labels gets neither the block nor the list. When labels are declared, a declared code with no label stops the program.

The root of the spec states the program's own codes, `refused` and `defect`, in an `after_long_help` text that every program gets, labelled or not:

    after_long_help "Exit codes:\n  2  refused: an unknown command, an undeclared argument or option, an input that does not decode\n  70  defect: what no command declared, a bug"

usage 7.5.0 reads an `exit_code <code> "<meaning>"` node under a command and at the root. As checked on 2026-12-14:
- `usage generate md` renders a command's nodes as a `### Exit Status` table (Code, Meaning) inside its entry. It renders root nodes as an `## Exit Status` table of their own, and also copies them into every command's table, ahead of the command's own codes and unsorted: a command with 0 and 3 under a root with 2 and 70 shows 2, 70, 0, 3.
- `usage generate json` keeps the root's `exit_codes` separate from each command's.
- The man page writes the root's codes as an `EXIT STATUS` section, but a command's codes only as its text has them.
- A command whose text holds the list and which also has nodes shows its codes twice in the Markdown reference.

Ground read:

- `docs/briefs/exit-codes-in-the-spec.md` — The brief: what usage 7.5.0 does with exit_code nodes (checked 2026-12-14), the two settled points and the three open questions.
- `src/internal/usage.ts` — exitCodesText puts the Markdown list into a command's tail, which goes into both long_help and help_md (tailOf, longHelpOf, helpMdOf). exitsNode writes the root's refused and defect codes as an after_long_help text.
- `src/internal/shapes.ts` — declaredCodes gives 0 plus every code in exits and verdicts, in ascending order, each once. exitCodesOf adds the program's labels to them and gives nothing when the program has no exitLabels.
- `src/adapters/commander.ts` — exitCodesBlock: the Exit codes: block at the end of a command's --help, with the codes padded to the widest.
- `src/contracts/command.ts` — Program.exitLabels: when it is declared, a code a command declares without a label stops the program.
- `src/internal/runner/run.ts` — exitLabelMissing: the runner's check that every declared code is labelled when the program labels codes.
- `src/internal/conformance/cases.ts` — usage.program-exits pins the root's after_long_help. usage.manual-entry pins the Exit codes: list in long_help and help_md (manualTail). exits.refused-shared lets a command map an error to the refused code.
- `README.md` — "A command's texts" says the reference follows the manual entry with the exit codes, then with the topics.
- `docs/roadmap.md` — exit-codes-in-the-spec is the open item under "Now". first-release comes after it, so the package is not yet released.

## 2. Problem

In the usage spec, a command's exit codes are prose inside a text. A tool reading the spec cannot get them as data. `usage generate json` has no `exit_codes` for the command, and the Markdown reference shows a bullet list in the entry's text where usage would render an Exit Status table. The program's own codes, `refused` and `defect`, have the same problem: they are a pre-formatted text at the root that no tool can read as codes. Writing nodes alongside the list does not fix this, because the Markdown reference then shows each code twice. The spec has to move the codes from prose into nodes.

## 3. Product goal

The usage spec carries every exit code as an `exit_code` node. Every program labels its codes, so every command's codes go in the command's block. The program's `refused` and `defect` codes go at the root. A reader of the spec, whether usage's Markdown generator, its JSON or any other tool, gets the codes as data, and the reference shows each command's codes once, as its Exit Status table. The terminal's `--help` keeps its Exit codes: block as it is written today.

> In the usage spec, an exit code is an exit_code node, never a line of prose.

## 4. Terminology

- **exit_code node** — usage's KDL node `exit_code <code> "<meaning>"`: an integer and a quoted meaning. It sits as a child of a `cmd` block or at the root of the spec.
- **exit labels** — The program's `exitLabels`: a label for 0 and for every code its commands declare. Every program declares them.
- **a command's codes** — 0, then every code in the command's `exits` and `verdicts`, in ascending order, each once, each with the program's label. This is what `exitCodesOf` gives, and the one source for both the help and the spec.
- **the program's codes** — The `refused` and `defect` codes of the program's `exits`. Any command can answer them, and the runner owns them.
- **the Exit codes: list** — The Markdown list (``Exit codes:`` then ``- `<code>` <label>`` lines) that the usage spec appends today to a command's `long_help` and `help_md`.
- **the Exit codes: block** — The plain-text block at the end of a command's `--help` (`Exit codes:` then `  <code>  <label>` lines).

## 5. Functional requirements

### 5.1 A program declares a label for every code

The system SHALL require, at type checking, that a program given to `defineProgram` declares in `exitLabels` a label for 0 and for every code its commands declare.

### 5.2 A missing label stops the program

IF a program that bypasses the types reaches the runner without a label for 0 or for a code one of its commands declares THEN the runner SHALL stop the program with its `defect` code, naming the command and the code, before it answers anything.

### 5.3 Every command's codes as nodes

The usage spec SHALL write, in each command's block, one `exit_code <code> "<label>"` node for each of the command's codes, in ascending order, each once, with the label written as a KDL string the way the spec's other strings are written.

### 5.4 Only commands carry command codes

The usage spec SHALL write no `exit_code` node in a group's block or in the help command's tree.

### 5.5 The list leaves the texts

The usage spec SHALL write no Exit codes: list in a command's `long_help` or `help_md`. The command's help, its manual entry and its topics stay exactly as the command declares them.

### 5.6 The program's codes at the root

The usage spec SHALL write the program's codes as two root `exit_code` nodes before its first command: first `refused`, meaning `refused: an unknown command, an undeclared argument or option, an input that does not decode`, then `defect`, meaning `defect: what no command declared, a bug`.

### 5.7 The root's exits text leaves

The usage spec SHALL write no root `after_long_help` that lists the program's codes.

### 5.8 --help keeps its block

WHEN a command is called with `--help`, THE runner SHALL end its help with the Exit codes: block, written byte for byte as it is today for a program that labels its codes.

### 5.9 Help and spec agree

For every command, the `exit_code` nodes the usage spec writes and the Exit codes: block its `--help` prints SHALL list the same codes, with the same labels, in the same order.

## 6. Surface

### package: `defineProgram`'s `exitLabels` — normative

Summary: A program must now label 0 and every code its commands declare, and the type checker rejects a program that does not.

before:

    defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 2, defect: 70 },
      commands: [build], // build declares exits: { BrokenLink: 3 }
    })

after:

    defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 2, defect: 70 },
      exitLabels: { 0: "the site was built", 3: "a link is broken" },
      commands: [build], // build declares exits: { BrokenLink: 3 }
    })

### file: the usage spec (`<program> --usage-spec`), a command's block — normative

Summary: The usage spec gives each command's exit codes as `exit_code` nodes, which usage renders as the entry's Exit Status table, and the long help no longer repeats them as a list.

before:

    cmd build help="Build the site" long_help="Builds every page into out/.\n\nExit codes:\n\n- `0` the site was built\n- `3` a link is broken" {
        flag --json help="Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines"
        flag --json-schema help="Print this command's contracts as JSON Schema, and run nothing"
    }

after:

    cmd build help="Build the site" long_help="Builds every page into out/." {
        flag --json help="Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines"
        flag --json-schema help="Print this command's contracts as JSON Schema, and run nothing"
        exit_code 0 "the site was built"
        exit_code 3 "a link is broken"
    }

### file: the usage spec (`<program> --usage-spec`), the root — normative

Summary: Every program's usage spec gives its refused and defect codes as root `exit_code` nodes, which usage renders as the reference's Exit Status section.

before:

    version "1.0.0"
    after_long_help "Exit codes:\n  2  refused: an unknown command, an undeclared argument or option, an input that does not decode\n  70  defect: what no command declared, a bug"
    flag --usage-spec hide=#true

after:

    version "1.0.0"
    exit_code 2 "refused: an unknown command, an undeclared argument or option, an input that does not decode"
    exit_code 70 "defect: what no command declared, a bug"
    flag --usage-spec hide=#true

### cli: <program> <command> --help — normative

Summary: Every command's help at the terminal ends with its Exit codes: block, written as before.

before:

    $ site build --help
    ...
    Exit codes:
      0  the site was built
      3  a link is broken

after:

    $ site build --help
    ...
    Exit codes:
      0  the site was built
      3  a link is broken

### file: the reference generated by `usage generate md` — indicative

Summary: The generated reference shows a command's exit codes once, as its Exit Status table, and shows the program's own codes in a table at the top.

before:

    ## `site build`

    Builds every page into out/.

    Exit codes:

    - `0` the site was built
    - `3` a link is broken

after:

    ## `site build`

    Builds every page into out/.

    ### Exit Status

    | Code | Meaning |
    | ---- | ------- |
    | 2 | refused: an unknown command, an undeclared argument or option, an input that does not decode |
    | 70 | defect: what no command declared, a bug |
    | 0 | the site was built |
    | 3 | a link is broken |

## 7. Non-goals

- The text of a manual entry (`manual-entry`): only the list that follows it in `help_md` changes.
- The variables a command reads, which are already written as `env` nodes.
- How usage renders the nodes: the order of the root codes it copies into each command's table, and the man page's handling of a command's own codes, belong to usage.
- Which codes a command declares: `declaredCodes` stays as it is.
- Labelling the program's `refused` and `defect` codes through `exitLabels`: their meanings stay the library's sentences.
- Exit codes on a group: a group declares none.
- `usageSpec` refusing what the runner refuses (a separate roadmap item).

## 8. Acceptance criteria

### A program without its labels does not type-check

Given a command with `exits: { BrokenLink: 3 }`, in one program that declares no `exitLabels`, one whose `exitLabels` lacks 0 and one whose `exitLabels` lacks 3, when each `defineProgram` call is type-checked, then each is a type error, and the same program with labels for 0 and 3 type-checks. (refs §5.1)

### A bypassed type still stops the program

Given a program built past the types, once with no `exitLabels` and once with no label for a code a command declares, when any of its commands is called, then it exits with the program's `defect` code, names the command and the unlabelled code on stderr, and runs nothing. (refs §5.2)

### A command writes its codes as nodes

Given a program with `exitLabels: { 0: "the site was built", 3: "a link is broken" }` and a command `build` with `exits: { BrokenLink: 3 }`, when `<program> --usage-spec` runs, then it exits 0, and `build`'s block holds `exit_code 0 "the site was built"` then `exit_code 3 "a link is broken"`, and no other `exit_code` node. (refs §5.3)

### Exits and verdicts, ascending, each once

Given a program whose command declares two exits that share code 5 and a verdict code 4, when `<program> --usage-spec` runs, then the command's block holds exactly `exit_code 0 …`, `exit_code 4 …` and `exit_code 5 …`, in that order, each once. (refs §5.3)

### A label is a KDL string

Given a program whose label for 0 contains a double quote, a backslash and a newline, when `<program> --usage-spec` runs, then the command's `exit_code 0` node carries the label escaped as the spec escapes its other strings (`\"`, `\\`, `\n`). (refs §5.3)

### Groups and the help tree carry no nodes

Given a program with `helpCommand: true`, a group `site` holding `build`, and `build` declaring a topic, when `<program> --usage-spec` runs, then the `site` block's own children and the `cmd help` tree hold no `exit_code` node, while `build`'s block does. (refs §5.4)

### The list leaves long_help and help_md

Given a program whose command `build` has help "Builds the site.", manual entry "Writes the site." and topic `links` ("Every link is followed."), when `<program> --usage-spec` runs, then `build`'s line carries `long_help="Builds the site.\n\n### links\n\nEvery link is followed."` and `help_md="Writes the site.\n\n### links\n\nEvery link is followed."`, and neither contains `Exit codes:`. (refs §5.5)

### A command with nothing after its help gets no long_help

Given a program whose command has a summary but no help, no manual entry and no topic, when `<program> --usage-spec` runs, then the command's line carries `help="<summary>"` and no `long_help` or `help_md` property. (refs §5.5)

### The program's codes at the root

Given a program with `exits: { refused: 2, defect: 70 }`, when `<program> --usage-spec` runs, then the root holds `exit_code 2 "refused: an unknown command, an undeclared argument or option, an input that does not decode"` followed by `exit_code 70 "defect: what no command declared, a bug"`, both before the first `cmd` line. (refs §5.6)

### No exits text at the root

Given any program, when `<program> --usage-spec` runs, then no root line starts with `after_long_help` and lists the program's codes. (refs §5.7)

### --help keeps its block

Given a program with `exitLabels: { 0: "the site was built", 3: "a link is broken" }` and a command `build` with `exits: { BrokenLink: 3 }`, when `<program> build --help` runs, then it exits 0, and its help contains `Exit codes:\n  0  the site was built\n  3  a link is broken`, as it did before the change. (refs §5.8)

### Help and spec list the same codes

Given a program with several commands that declare different exits and verdicts, when each command's `--help` and the program's `--usage-spec` run, then for each command, the pairs (code, label) read from its `exit_code` nodes equal, in order, the pairs read from its Exit codes: block. (refs §5.9)

## 9. Open questions

None.

## 9b. Arbitrated questions

### q-long-help — Once the nodes carry a command's codes, does the Exit codes: list leave the command's texts?

- drop — The list leaves both `long_help` and `help_md` — abandons: The man page's per-command codes: usage 7.5.0 writes a command's codes there only as its text has them, so a command's own codes vanish from the man page.
- keep-both — The list stays in `long_help` and `help_md`, next to the nodes — abandons: A reference that states each code once: every Markdown entry shows the list, then the table.
- keep-long-help — The list leaves `help_md` and stays in `long_help` — abandons: One rule for every command: an entry without a manual entry still shows its codes twice in the Markdown reference, and one with a manual entry shows them once.

Recommendation: drop — The brief's purpose is to have the codes as data instead of prose. Keeping the list in either text puts the codes back as prose and shows them twice in the reference the README points readers to. The man page loss is a gap in usage's renderer, not in the spec. The terminal keeps the codes in `--help`, and the man page keeps the program's codes through the root's EXIT STATUS section.

Decision: drop — by operator (Rémy Loubradou), 2026-12-14
Why: Correction to this option's stated loss: usage 7.5.0 does write a command's exit_code nodes in the man page, as an `Exit status:` list under the command (checked again on 2026-12-14, with no `Exit codes:` text in the command). Dropping the list loses nothing, in the Markdown reference or in the man page. Advocate: The strongest case for keep-both: a tool that reads only `long_help` keeps seeing the codes without learning the `exit_code` node. Principles: S1, S4. Reversibility: cheap. Revised: none.

### q-unlabelled — Does a program that labels no code still get exit_code nodes under its commands, and with what meaning?

- none — No command nodes, matching the help, which has no Exit codes: block without labels — abandons: The codes as data for a program that never labelled them: its spec says nothing of what its commands answer beyond the program's codes.
- tag-names — Nodes whose meaning is the exit's tag name (`Unknown`), and an empty meaning for 0 and the verdicts — abandons: Meanings written for a reader: a tag is a name in code, and the spec would state codes that the program's `--help` does not.
- bare — Nodes with an empty meaning — abandons: A readable table: the Meaning column is blank for every code, and the codes still disagree with `--help`.

Recommendation: none — Settled point 2 makes `exitCodesOf` the one source, and it gives nothing without labels. Writing nodes anyway means inventing meanings the program never wrote. A program that wants its codes in the reference labels them, which costs one record.

Decision: other — by operator (Rémy Loubradou), 2026-12-14
Why: Labels become required: defineProgram's signature asks for a label for 0 and for every code its commands declare, checked by the type checker (the run-time stop stays for code that bypasses the types). Every program then has its labels, and a program without them no longer exists, so every command gets its exit_code nodes. The package is not published yet, so no dependent breaks; phax already labels its codes. Also: usage 7.5.0 refuses an exit_code node with an empty description, so the bare option was not possible. Advocate: The strongest case for none: labels stay optional, so a small program declares its commands without writing a record it may never read, and the spec invents no meaning for it. Principles: S2, C3, C4. Reversibility: cheap. Revised: productGoal, terminology, requirements, surface, nonGoals, acceptanceCriteria, planningNote, docsPage.

### q-program-codes — Where are the program's `refused` and `defect` codes written: once at the root, under each command, or left as the root's text?

- root-nodes — Two root `exit_code` nodes in place of the root's `after_long_help` text — abandons: Sorted per-command tables in the Markdown reference: usage copies the root codes in front of each command's own codes (2, 70, 0, 3), and a command that maps an error to the refused code shows 2 twice, with two meanings.
- per-command — Two more `exit_code` nodes in every command's block — abandons: Agreement between the help and the spec: the codes no longer come from `exitCodesOf` alone, and the `--help` block does not list them.
- keep-text — The root keeps its `after_long_help` text, with no root nodes — abandons: The program's codes as data: JSON readers get no root `exit_codes`, and the man page gets no EXIT STATUS section.

Recommendation: root-nodes — Any command can answer `refused` and `defect`, and usage's root `exit_code` models exactly that: JSON keeps them separate from each command's codes, and the man page gains an EXIT STATUS section. The cost is how usage orders and repeats them in the Markdown tables. That is cosmetic and belongs to usage, whereas the other two options break settled point 2 or the purpose of the brief.

Decision: root-nodes — by operator (Rémy Loubradou), 2026-12-14
Why: Follow usage's API, which has both levels: the program's codes (refused, defect), which any command can answer, as exit_code nodes at the root; each command's own codes as exit_code nodes under it. Keeping the root's text would hide them: usage 7.5.0's Markdown reference does not render the root's after_long_help. Advocate: The strongest case for per-command: each command's block states every code it can answer, in one sorted table, without relying on how usage merges the root's codes. Principles: S1, S4. Reversibility: cheap. Revised: none.

## 10. Implementation-planning note

Settled:

- `--help` keeps its Exit codes: block byte for byte.
- A command's codes and labels come from `exitCodesOf`, for both the nodes and the help's block.
- The node shape is the one usage 7.5.0 reads: `exit_code <code> "<meaning>"`, with the code as a bare integer and the meaning as a quoted KDL string.
- `exitLabels` is required by `defineProgram`'s signature, and the runner's stop for a missing label stays for code that bypasses the types.
- The list leaves `long_help` and `help_md`, and the program's codes are root nodes.

Left open:

- Where the `exit_code` nodes sit among a command's children (after its arguments is the sketch) and where the root nodes sit before the first command (where `after_long_help` stood is the sketch).
- The ids of the new conformance cases (for example `usage.command-exit-codes` and `usage.program-exit-codes`).
- How the type checker is made to require the labels, and how the type errors are tested.

Constraints:

- The package is unreleased (`first-release` follows this item), so the conformance cases `usage.program-exits` and `usage.manual-entry`, which assert the root's text and the list in `long_help`/`help_md`, may be amended rather than kept. After the change, no case may assert the old list or text, and no case may expect a program without labels to run.
- Every program in the repository, the README's `hello` example included, declares its `exitLabels`.
- The README's "A command's texts" paragraph, which says the reference follows the manual entry with the exit codes and then the topics, is rewritten in the same change.
- The roadmap item `exit-codes-in-the-spec` is ticked in the same change.
- `pnpm check:full` passes with no baseline entry added.

## 11. Docs page

Page: README.md, section "A command's texts"

Reader: A program author who generates the reference with `usage generate md` and wants to know where each command's exit codes appear.

Example: The reference opens `site build` with the manual entry, then its topics. The codes the program labels in `exitLabels`, which every program declares, appear as the entry's Exit Status table, after the program's own `refused` and `defect` codes, which usage lists first. `site build --help` still ends with its `Exit codes:` block.

## 12. Decision log

- 2026-12-14 q-long-help decided drop — operator (Rémy Loubradou)
- 2026-12-14 q-unlabelled decided other — operator (Rémy Loubradou) — revised 8 sections
- 2026-12-14 q-program-codes decided root-nodes — operator (Rémy Loubradou)
