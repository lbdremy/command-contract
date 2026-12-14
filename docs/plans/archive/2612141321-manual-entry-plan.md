---
status: Completed
source-spec: docs/specs/2612140931-manual-entry.md
completes-spec: true
approved:
  date: 2026-12-14
  baseline: a0af0f4
---
# Manual entry

A command, and a group, can declare a manual entry (`manual`), a Markdown text written by hand for the reference. The usage spec writes it as the node's `help_md`, after `long_help` (and, on a group, before `subcommand_required`); on a command with a tail (the Exit codes list and the topics), `help_md` is the manual entry, a blank line, then the tail exactly as `long_help` writes it. Nothing the terminal prints changes, and a node without a manual entry is byte for byte what the library writes today. An empty or whitespace-only manual entry stops the program with the `defect` code, like an empty topic. Two new conformance cases hold a runner in another language to the same spec.

The work goes inside-out: the contract field and the usage writer first (phase-01), then the runner's misdeclaration stop (phase-02), then the conformance cases, the README section and the roadmap tick (phase-03). Every phase's outcome is checked by `pnpm test` and the rest of the `standard` profile.

## Gate profile

`standard`

## Required commands

- (none)

The plan introduces no command: every phase runs the repository's existing pnpm scripts, and the one test that reads a spec back calls the `usage` CLI that `mise.toml` already pins and `src/internal/runner/usage.test.ts` already calls.

## Technical arbitrations

- The field is `manual` on `CommandDef`, `Grouping` and `defineGroup`'s argument (q-name, q-scope decided); `flatten` in `src/internal/define.ts` copies it onto a grouping only when declared, so a grouping without one keeps exactly the keys it has today. Loss accepted: none beyond q-name's.
- `help_md` is computed from the same tail `long_help` uses: `src/internal/usage.ts` splits `longHelpOf` into the tail (the Exit codes text when the program labels codes, then each topic as `### <name>\n\n<text>`) and the two properties built from it: `long_help` = help (or summary) then the tail, or the help alone when the tail is empty, as today; `help_md` = the manual entry then the tail, joined by blank lines, or the manual entry alone when the tail is empty. Loss accepted: none; the one tail is the guarantee that `help_md` and `long_help` never drift.
- The empty-manual stop is a new check `manualMisdeclared` in `src/internal/runner/run.ts`, placed in `misdeclared` right after `topicsMisdeclared`. It walks the runner's own `treeOf(program)` in program order, a group checked before what it holds, and names the entry by its full name: `error: <full name> declares a manual with no text`. Loss accepted: when a program has both an empty topic and an empty manual entry, only the topic is named first, as every misdeclaration check reports one defect at a time.
- The conformance cases are `usage.manual-entry` (the header lines, the tail, the absence of `help_md`) and `usage.manual-entry-empty` (the stop on a command and on a group). They go in a new `manualEntryCases` array spread after `environmentGainCases` and before `gainCases`, because `src/internal/conformance/case-ids.test.ts` requires the gains' ids to end the table. No released case is edited. Loss accepted: none.
- The verbatim criterion (ac-verbatim) is read back through the `usage` CLI (`usage generate json`), the real KDL reader, as `src/internal/runner/usage.test.ts` already does, rather than through a decoder written by the same hand as the encoder. Loss accepted: that one test is medium-sized (a subprocess), like its neighbours in that file.

---

## phase-01 — The manual entry in the contract and the usage spec {#phase-01-manual-in-the-spec}

**Recommended model:** claude-sonnet-5-5
**Recommended effort:** medium

A command and a group declare `manual`, and `--usage-spec` writes it as the node's `help_md`: on a command, the manual entry followed by the same tail its `long_help` carries; on a group, the manual entry, before `subcommand_required`. A node without a manual entry, and everything the terminal prints, stay byte for byte as they are.

### Detailed instructions

- In `src/contracts/command.ts`, add `readonly manual?: string;` to `CommandDef`, right after `help`, and to `Grouping`, right after `help`. Each doc comment says what the text is for (the command's or group's entry in the reference, a Markdown text written by hand, distinct from its summary and its help), where the spec writes it (as the `cmd` node's `help_md`, after `long_help`; for a command, followed by its Exit codes list and its topics as `long_help` writes them; for a group, before `subcommand_required`), and that the terminal never shows it (`-h`, `--help`, the help command, the topics, the spec's `help` and `long_help`). Say that an empty or whitespace-only manual entry stops the program (the runner check lands in phase-02 of this plan; the comment describes the contract).
- In `src/internal/define.ts`, add `readonly manual?: string;` to `defineGroup`'s parameter type, after `help`, and mention it in `defineGroup`'s doc comment beside `help` and `examples`. In `flatten`, copy it onto the grouping only when declared: `...(entry.manual === undefined ? {} : { manual: entry.manual })`, beside the `help` line, so a grouping without one keeps the keys it has today. `defineCommand` needs no change: it takes a `CommandDef`.
- In `src/internal/usage.ts`, split `longHelpOf` into: (a) a function answering the command's tail as a list of parts: the `exitCodesText(codes)` part when `codes` is defined and non-empty, then one `### <topic name>\n\n<topic text>` part per topic, exactly the `after` array of today; (b) `longHelpOf`, unchanged in output: `command.help` when the tail is empty, else `[command.help ?? command.summary, ...tail].join("\n\n")`; (c) a new function answering the command's `help_md`: `undefined` when `command.manual` is undefined, else `[command.manual, ...tail].join("\n\n")` (the manual entry alone when the tail is empty). Compute `exitCodesOf(writing, command)` once in `commandNode` and hand it to both.
- In `commandNode`, append `${property("help_md", <the help_md>)}` right after the `long_help` property of the `cmd` header. `property` already writes nothing for `undefined` and quotes through `quoted`, so the manual entry is written as declared with the spec's KDL escapes; never trim or otherwise alter the text.
- In `entryNode`, for a group, append `${property("help_md", group.manual)}` right after `${property("long_help", group.help)}` and before the `subcommand_required=#true` part. With plain groups (`usage.groups: "plain"`) `help_md` is then the header's last property.
- Update the doc comments of `longHelpOf`, `commandNode`, `entryNode` and `usageSpec` to mention the `help_md` property. Do not touch the help renderer, the catalogue, `--json-schema` or the topics: the terminal never reads `manual`.
- Create `src/internal/runner/manual-entry.test.ts`, a Vitest file in the style of `src/internal/runner/help-topics.test.ts`: import `defineCommand`, `defineGroup`, `defineProgram`, `reject`, `usageSpec` and the types from `../../index.ts`, and `call` from `./testing/memory-io.ts`. Build a program `site` (version `1.0.0`, `helpCommand: true`, `exits: { refused: 64, defect: 70 }`) through a builder that takes the commands and optional `exitLabels`, and command/group builders that take an optional manual entry, so every test can build the same program with and without manual entries.
- In that file, test (ac-cmd-help-md): a command `build` with summary `Build the site`, help `Builds every page.` and manual `Writes every page of the site.`, no labels, no topics; `call(program, { argv: ["--usage-spec"] })` exits 0 with `err` empty, and its `cmd build` header line equals `cmd build help="Build the site" long_help="Builds every page." help_md="Writes every page of the site." {` exactly (find the line by its `cmd build ` prefix, trimmed of its indent).
- Test (ac-cmd-tail): with `exitLabels: { 0: "success" }` and a topic `{ name: "links", text: "Every link is followed." }`, the `cmd build` header holds `help_md="Writes the site.\\n\\nExit codes:\\n\\n- \`0\` success\\n\\n### links\\n\\nEvery link is followed."` (the KDL-escaped form), and its `long_help` value is the same text with `Writes the site.` replaced by the help. Add the boundary cases: a manual entry with labels but no topics, and with topics but no labels, each followed by exactly that part.
- Test (ac-group-help-md): a group `site` with a summary, a help and manual `The site commands.` writes `cmd site help="<summary>" long_help="<help>" help_md="The site commands." subcommand_required=#true {`; a group with a manual entry and no help writes `help_md` right after `help`; with `usage: { flag: "usage", groups: "plain" }` the header ends `help_md="The site commands." {`.
- Test (ac-absent, ac-terminal-spec): build one program whose commands and groups all declare manual entries (with labels and a topic) and the same program without them; the spec without them holds no `help_md`, and the spec with them, with every ` help_md="…"` property removed (a regex over the KDL quoted string: `/ help_md="(?:[^"\\\\]|\\\\.)*"/g`), equals the spec without them byte for byte, so `help` and `long_help` are untouched. The existing exact-spec tests in `help-topics.test.ts` and `usage.test.ts` must keep passing unchanged: they are the regression oracle for the spec of today.
- Test (ac-terminal): for each argv of `["site", "build", "--help"]`, `["site", "build", "-h"]`, `["help", "site", "build"]`, `["help", "site", "build", "links"]`, `["site", "--help"]` and `["site"]` (a group alone writes its help on stderr), the code, `out` and `err` of the program with manual entries equal those of the program without, and neither stream contains either manual text.
- In `src/internal/runner/usage.test.ts`, add the verbatim test (ac-verbatim): a command whose manual entry is Markdown holding backticks, a double quote, a backslash, a tab and two paragraphs (e.g. ``Run `site build`.\n\nA "quoted" path C:\\out\tand a tab.``) is written into a spec, the spec is read back through the `usage` CLI the way `parsedByUsage` does (`usage generate json -f <file>`), and the value usage reads for the command's `help_md` equals the declared text character for character. First run `usage generate json` once on a sample spec holding a `help_md` to learn the key usage's JSON uses for it (it writes `long_help` as `help_long`), and add that key to the test's `Cmd` schema as an optional nullable string. If usage's JSON carries no such key, instead read the quoted value back with a small test-local reader of KDL 2 string escapes (`\\`, `\"`, `\n`, `\r`, `\t`, `\u{…}`) and say so in the handoff.

### Planned files to create

- `src/internal/runner/manual-entry.test.ts`

### Planned files to edit

- `src/contracts/command.ts`
- `src/internal/define.ts`
- `src/internal/usage.ts`
- `src/internal/runner/usage.test.ts`

### Optional files that may be edited

- `src/internal/define.test.ts`
- `src/internal/runner/testing/memory-io.ts`

### Boundary contracts

Contract → usage writer: `src/internal/usage.ts` (internal) reads the new optional `manual` of `CommandDef` and `Grouping` (contracts); the contract stays free of the runner. defineGroup → Grouping: `flatten` carries `manual` from the declared group onto each command's grouping, present only when declared. Usage writer → `usage` CLI and a runner in another language: the `cmd` header writes `help`, `long_help`, `help_md`, then `subcommand_required` for a group, in that order, which phase-03's conformance cases pin byte for byte.

### Test strategy

- a command's manual entry is written as help_md after long_help, and the spec still exits 0 with nothing on stderr — small · example · the exact cmd build header line of the spec · in-phase · ac-cmd-help-md
- help_md is the manual entry, a blank line, then the Exit codes list and the topics exactly as long_help writes them, and the manual alone without a tail — small · boundary · the expected escaped help_md text and the long_help with its help replaced · in-phase · ac-cmd-tail
- a group's manual entry is written as help_md after long_help and before subcommand_required, and last on a plain group — small · example · the exact cmd site header line · in-phase · ac-group-help-md
- a manual entry with backticks, a double quote, a backslash, a tab and two paragraphs reads back unchanged — medium · example · the help_md value the usage CLI reads from the spec, equal to the declared text · in-phase · ac-verbatim
- a program without manual entries writes no help_md, and removing help_md from a program with them gives the spec without them byte for byte — small · metamorphic · the spec of the same program without manual entries · in-phase · ac-absent
- the spec's help and long_help of a command are those it writes without a manual entry — small · metamorphic · the spec of the same program without manual entries · in-phase · ac-terminal-spec
- --help, -h, help <command>, help <command> <topic>, a group's --help and a group alone print what they print without manual entries, and never the manual text — small · metamorphic · code, stdout and stderr of the same calls on the program without manual entries · in-phase · ac-terminal

### Implementation order

1. `src/contracts/command.ts`: the two fields and their doc comments.
2. `src/internal/define.ts`: defineGroup's parameter and flatten.
3. `src/internal/usage.ts`: the tail split, help_md on commands and groups.
4. `src/internal/runner/manual-entry.test.ts`: the spec and terminal tests.
5. `src/internal/runner/usage.test.ts`: the verbatim read-back through the usage CLI.

### Excluded scope

- The empty-manual stop in the runner (phase-02).
- The conformance cases, the README section and the roadmap (phase-03).
- `help_md` on flags and arguments, `before_help_md` and `after_help_md`.
- Any change to `--help`, `-h`, the help command, the topics, the man page, the catalogue or `--json-schema`.
- Moving the Exit codes list out of long_help or help_md (`exit-codes-in-the-spec`).

### Verification

The new tests in `src/internal/runner/manual-entry.test.ts` pass, the verbatim test in `src/internal/runner/usage.test.ts` passes against the pinned usage CLI, and the existing exact-spec assertions in `help-topics.test.ts`, `usage.test.ts` and the conformance suite pass without a single edit, showing the spec of a program without manual entries is unchanged.

### Expected handoff content

The exact field names and places (`CommandDef.manual`, `Grouping.manual`, defineGroup's `manual`), the names of the new helper functions in `src/internal/usage.ts` (the tail and the help_md function), the property order written on a command and a group header, the key usage's `generate json` uses for `help_md` (or that a test-local reader was used, and why), the test builders in `src/internal/runner/manual-entry.test.ts` that phase-02 reuses (the program builder and how a command or group gets a manual entry), and any deviation from the planned file lists with its reason.

### Commit subject

`feat(usage): write a command's and a group's manual entry as help_md`

### Commit body

A command and a group declare `manual`, a Markdown text written by hand for the reference. The usage spec writes it as the cmd node's help_md, after long_help: on a command, followed by the same tail long_help carries (the Exit codes list, then the topics); on a group, before subcommand_required. A node without a manual entry is written exactly as before, and nothing the terminal prints reads the field.

Tests pin the header lines, the tail, the absence of help_md, the unchanged terminal output, and the text read back unchanged by the usage CLI.

---

## phase-02 — An empty manual entry stops the program {#phase-02-empty-manual-stop}

**Recommended model:** claude-haiku-5-5
**Recommended effort:** medium
**Assignment reason:** claude-haiku-5-5 at medium instead of the default claude-sonnet-5-5: the phase reproduces `topicsMisdeclared` and `retiredCollision`, which sit beside it in the same file, and the instructions name the walk, the line and every test case; `pnpm test` checks it.

A program whose command or group declares a manual entry that is empty or only whitespace stops before any command runs, with the program's `defect` code and one stderr line naming the command or group by its full name, as an empty topic does today.

### Detailed instructions

- In `src/internal/runner/run.ts`, add a function `manualMisdeclared<R>(program: Program<R>): string | undefined` next to `topicsMisdeclared`, with a doc comment: the first command or group, in program order, a group before what it holds, that declares a manual entry that is empty or only whitespace.
- Implement it as a recursive walk over the runner's own `treeOf(program)` (it answers `Entry<R>` nodes: `{ kind: "command", command }` or `{ kind: "group", name, grouping, entries }`), the way `retiredCollision` walks it with a `path` of words: for a group, check `entry.grouping.manual`, name it `[...path, entry.name].join(" ")`, then walk `entry.entries`; for a command, check `entry.command.manual` and name it `fullName(entry.command).join(" ")`.
- A manual entry is empty when it is declared and `manual.trim() === ""`; an undeclared one (`undefined`) is fine. Answer `line(`error: ${name} declares a manual with no text`)`, the same `line` helper the other checks use.
- Add `manualMisdeclared(program) ??` to the `misdeclared` chain right after `topicsMisdeclared(program) ??`, and add "an empty manual entry" to `misdeclared`'s doc comment list.
- In `src/internal/runner/manual-entry.test.ts` (created in phase-01 with a `site` program builder: `helpCommand: true`, `exits: { refused: 64, defect: 70 }`), add a `describe` for the stop, in the style of the misdeclared-topic table of `src/internal/runner/help-topics.test.ts`: a command `ok` whose run records that it ran (push to an array, or a flag), beside a command `bare` whose manual entry is `""`, then `" \t\n"`; calling `["ok"]` exits 70, `out` is empty, `err` is exactly `error: bare declares a manual with no text\n`, and `ok` never ran.
- Add the group cases: `ok` beside a group `site` whose manual entry is `" \n"` (holding any command): calling `["ok"]` exits 70, `err` is exactly `error: site declares a manual with no text\n`, and `ok` never ran. And a command `bare` with an empty manual inside the group `site`: `err` names it by its full name, `error: site bare declares a manual with no text\n`.
- Add the boundary: a manual entry with surrounding whitespace around text (`"  Writes the site.\n"`) does not stop the program, and `ok` runs and exits 0.
- Also check that `--usage-spec` and `--help` on a program with an empty manual entry exit 70 with the same line (the misdeclaration checks run before anything is answered), so a broken program never writes a spec with an empty `help_md`.

### Planned files to create

- (none)

### Planned files to edit

- `src/internal/runner/run.ts`
- `src/internal/runner/manual-entry.test.ts`

### Optional files that may be edited

- (none)

### Boundary contracts

Contract → runner: the runner (internal) reads `CommandDef.manual` and `Grouping.manual` (contracts, added in phase-01) only to refuse an empty one; the stderr line `error: <full name> declares a manual with no text` and the program's `defect` code are what phase-03's conformance case checks, by the name it carries rather than by the exact wording.

### Test strategy

- a command whose manual entry is empty or only whitespace stops the program with the defect code and a stderr line naming it, and the called command never runs — small · table · exit 70, empty stdout, the exact stderr line and an empty run record · in-phase · ac-empty-command
- a group whose manual entry is only whitespace stops the program with the defect code and a stderr line naming the group, and the called command never runs — small · example · exit 70, the exact stderr line naming site and an empty run record · in-phase · ac-empty-group
- a manual entry with text and surrounding whitespace does not stop the program, and a command in a group is named by its full name — small · boundary · exit 0 with ok run, and the stderr line naming site bare · in-phase

### Implementation order

1. `manualMisdeclared` and its place in `misdeclared`, in `src/internal/runner/run.ts`.
2. The table and the boundary tests in `src/internal/runner/manual-entry.test.ts`.

### Excluded scope

- Validating the manual entry's Markdown beyond its being non-empty.
- The conformance cases (phase-03).
- Any change to the other misdeclaration checks or their order.

### Verification

The new tests show the stop on an empty and a whitespace-only manual entry for a command, a nested command and a group, with the exact stderr line and exit 70, and that `ok` never ran; the existing misdeclared-topic tests in `help-topics.test.ts` pass unchanged.

### Expected handoff content

The function name and place of `manualMisdeclared` in `src/internal/runner/run.ts`, its position in the `misdeclared` chain, the exact stderr line it writes for a command and a group, the order it walks entries in, and any deviation from the planned file lists with its reason.

### Commit subject

`feat(runner): stop a program whose manual entry is empty`

### Commit body

A command or a group declaring a manual entry that is empty or only whitespace now stops the program before any command runs, with the program's defect code and the line `error: <full name> declares a manual with no text`, as an empty topic does. The check walks the program's groups and commands in order, after the topics check.

Tests cover a command, a nested command and a group, an empty and a whitespace-only text, and a text with surrounding whitespace that still runs.

---

## phase-03 — Conformance cases, README and roadmap {#phase-03-conformance-and-docs}

**Recommended model:** claude-sonnet-5-5
**Recommended effort:** medium

The conformance suite holds a runner in another language to the same `help_md` under two new case ids, the README tells a program author what each of a command's texts is for and how the reference is generated, and the roadmap ticks `manual-entry`.

### Detailed instructions

- In `src/internal/conformance/cases.ts`, add a new array `const manualEntryCases: readonly Case[] = [...]` holding two cases, placed after `environmentGainCases` in the file, and spread it in `cases` right after `...environmentGainCases,` and before `...gainCases,` (the gains' ids must end the table: `src/internal/conformance/case-ids.test.ts`). Do not edit any existing case: a released case is never edited. The file must stay free of Node and of a test runner (`src/package.test.ts`).
- Add the program builders the cases need beside the array, in the file's style (`programWith`, `envProgram`): a `suite` program (`version: "9.9.9"`, `exits: { refused: REFUSED, defect: DEFECT }`) that also takes `exitLabels`. Build commands with `defineCommand` directly where they need `help`, `manual` or `topics` (the `recording` helper declares none), and reuse `recording("ok", {})` for the command that must never run.
- Case `usage.manual-entry`, with a comment saying what it checks (a command's and a group's manual entry as `help_md`, header lines byte for byte, the tail after it, none where none is declared): (1) a program, no labels, with a group `site` (summary `Build and serve the site`, help `Commands that read the pages under src/.`, manual `The site commands.`) holding a command `build` (summary `Build the site`, help `Builds every page.`, manual `Writes every page of the site.`) and a command `serve` without a manual entry; on `--usage-spec` it exits 0 with an empty `err`, the `cmd site ` line is exactly `cmd site help="Build and serve the site" long_help="Commands that read the pages under src/." help_md="The site commands." subcommand_required=#true {`, the `cmd build ` line, trimmed of its indent, is exactly `cmd build help="Build the site" long_help="Builds every page." help_md="Writes every page of the site." {`, and the `cmd serve ` line holds no `help_md`; (2) a program labelling `{ 0: "built" }` with a command `build` (help `Builds the site.`, manual `Writes the site.`, topic `links` with text `Every link is followed.`): its header line holds `help_md="Writes the site.\\n\\nExit codes:\\n\\n- \`0\` built\\n\\n### links\\n\\nEvery link is followed."` right after its `long_help`; (3) a program with no manual entry anywhere writes a spec with no `help_md` at all. Use `is`, `has`, `lacks`, `ended` and `verdict`.
- Case `usage.manual-entry-empty`, with a comment: for a command `bare` whose manual entry is `""`, then `" \t\n"`, beside `ok`, calling `["ok"]` yields `...defect(called)`, `naming(called, "bare")` and `ran([ok])`; for a group `site` whose manual entry is `" \n"`, beside `ok`, the same with `naming(called, "site")`. Check the name and the defect, not the line's exact wording, as `usage.command-env-undescribed` does.
- Create `src/internal/conformance/manual-entry.test.ts`, in the style of `src/internal/conformance/environment.test.ts`: run `conformance(runner)` once and assert that `usage.manual-entry` and `usage.manual-entry-empty` each hold (`{ held: true, why: undefined }`), so a missing id fails rather than being skipped. `src/internal/conformance/suite.test.ts` already runs every case against Commander's runner and needs no edit.
- In `README.md`, add a short section on a command's texts beside the paragraph on `--usage-spec` (after it, before `## Three entries`): `summary` is the line a list shows, `help` is what `--help` prints at the terminal, `topics` are the long help by topic, and `manual` is the entry written by hand for the reference, which the usage spec writes as `help_md` and the terminal never shows; a group declares `summary`, `help` and `manual` the same way. Include the spec's §11 example (the `build` command with its `manual`, then `site --usage-spec > site.usage.kdl` and `usage generate md -f site.usage.kdl --out-file docs/reference.md`) and say that the reference opens `site build` with the manual entry, followed by its exit codes and topics, while `site build --help` prints the help. Keep the README's prose style: short declarative sentences.
- In `docs/roadmap.md`, tick the `manual-entry` item (`- [ ]` to `- [x]`) and add the landing date `(2026-12-14)` after its name, as the maintainer's items show their date. Leave the other items as they are.

### Planned files to create

- `src/internal/conformance/manual-entry.test.ts`

### Planned files to edit

- `src/internal/conformance/cases.ts`
- `README.md`
- `docs/roadmap.md`

### Optional files that may be edited

- (none)

### Boundary contracts

Conformance suite → a runner in any language: the two new ids are the names a runner in another language gives its tests; `usage.manual-entry` pins the `cmd` header lines byte for byte (`help`, `long_help`, `help_md`, then `subcommand_required` for a group) and the tail after the manual entry, and `usage.manual-entry-empty` pins the defect exit, the empty stdout, the name on stderr and that nothing ran. The suite reads only the contract and a `Runner`, never Node.

### Test strategy

- the suite checks a command's and a group's help_md header lines byte for byte, the tail after the manual entry and no help_md where none is declared, and Commander's runner holds the case — small · example · the case's verdict held with no why, run against Commander's runner · in-phase · ac-conformance
- the suite checks the defect stop on an empty command and an empty group manual entry, and Commander's runner holds the case — small · example · the case's verdict held with no why, run against Commander's runner · in-phase · ac-conformance
- the case ids stay unique, dotted lower-case words, and the gains' ids still end the table — small · example · the existing case-ids test, unedited · in-phase

### Implementation order

1. The builders and the two cases in `src/internal/conformance/cases.ts`, spread before the gains.
2. `src/internal/conformance/manual-entry.test.ts`.
3. The README section.
4. The roadmap tick.

### Excluded scope

- Editing any released conformance case.
- The exit codes as usage exit_code nodes (`exit-codes-in-the-spec`).
- Writing the manual entries of phax's and holdline's commands.
- A docs page beyond the README section.

### Verification

`src/internal/conformance/manual-entry.test.ts` shows both new cases held by Commander's runner, `suite.test.ts` and `case-ids.test.ts` pass unedited, and `git diff` of `src/internal/conformance/cases.ts` adds lines only, with no existing case's body changed.

### Expected handoff content

The two case ids and where `manualEntryCases` sits in the `cases` table, what each case checks, the README section's heading and place, the roadmap line as ticked, a confirmation that no released case was edited, and any deviation from the planned file lists with its reason.

### Commit subject

`feat(conformance): hold a runner to the manual entry's help_md`

### Commit body

Two new conformance cases hold a runner in another language to the same help_md: usage.manual-entry checks a command's and a group's header lines byte for byte, the exit codes and topics after the manual entry, and no help_md where none is declared; usage.manual-entry-empty checks that an empty manual entry on a command or a group stops the program with the defect code before anything runs. No released case is edited.

The README says what each of a command's texts is for and how the reference is generated from the spec, and the roadmap ticks manual-entry.
