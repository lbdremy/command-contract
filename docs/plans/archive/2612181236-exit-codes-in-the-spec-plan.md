---
status: Completed
source-spec: docs/specs/2612141742-exit-codes-in-the-spec.md
completes-spec: true
approved:
  date: 2026-12-22
  baseline: 41d5e48
---
# Exit codes in the spec

A command's exit codes leave the usage spec's prose and become usage `exit_code` nodes, and every program labels its codes. Three phases, inside-out. phase-01 changes what `usageSpec` writes: each command's codes from `exitCodesOf` become `exit_code <code> "<label>"` nodes, the last children of the command's block; the `Exit codes:` list leaves `long_help` and `help_md`; the root's `after_long_help` exits text becomes two root `exit_code` nodes, `refused` then `defect`. The conformance cases that pinned the old text are amended (the package is unreleased), and a new case pins the nodes. phase-02 makes `exitLabels` required. `defineCommand` and `defineGroup` carry a command's codes as literal types, `defineProgram` asks for a label for 0 and for every one of them, and the runner stops a program that reaches it without labels. Every program in the repository then labels its codes. phase-03 rewrites the README's "A command's texts" paragraph and its `hello` example, and ticks the roadmap item. The terminal's `--help` `Exit codes:` block (`exitCodesBlock` in `src/adapters/commander.ts`) is never touched: it stays byte for byte as it is.

## Gate profile

`standard`

## Required commands

- (none)

No new command. The tests already run the `usage` CLI that mise pins (`src/internal/runner/usage.test.ts`), and the type-level assertions run in the existing type check (`tsconfig.test.json` covers `src/**` and `examples/**`).

## Technical arbitrations

- Phase order: the spec changes first (phase-01), and labels become required after (phase-02). Loss accepted: between the two phases, a program that labels no code gets the root nodes but no command nodes. That state is never released. The other order would first add the `Exit codes:` list to every command's `long_help` in every pinned test, then take it out again.
- How `defineProgram` knows a command's codes: `CommandDef`, `Command` and `Group` get one more type parameter, the union of the command's codes, defaulting to `ExitCode` (`number`). `defineCommand` infers it from the values of `exits` and the keys of `verdicts`, and `defineGroup` takes the union of its entries' codes. `defineProgram` asks for `exitLabels` covering `0 | <codes>`. Loss accepted: the public `Command` and `Group` types get a parameter, and a command typed by hand as a plain `Command` (for example `listTodos` in `src/internal/runner/testing/todos.ts`) widens its codes to `number`. Its labels are then checked only by the runner, at run time. The alternative, requiring `exitLabels` only to be present, would type-check a program that lacks the label for 3, which `ac-labels-type-checked` refuses.
- Extra labels stay allowed: `exitLabels` must cover 0 and every declared code, and may also label codes that no command declares (the required record is intersected with `Readonly<Record<number, string>>`). Loss accepted: a stale label, for a code no command answers any more, goes unnoticed. The runner has never refused such a label, and the spec asks only for coverage.
- `exitLabels` is required in the `Program` contract (`src/contracts/command.ts`) as well as in `defineProgram`'s `ProgramDeclared`, because every program declares them. Loss accepted: any `Program` value built by hand must label its codes too. A test that bypasses the types cannot use a type assertion (Oxlint closes them), so it deletes the key from a copy with `Reflect.deleteProperty`, or labels a plain `Command` incompletely. The runner keeps its run-time stop for such objects.
- Where the nodes sit. A command's `exit_code` nodes are the last children of its block, after its `env` nodes, examples, flags and args. The two root nodes stand where `after_long_help` stood: after `version`, `license`, `min_usage_version` and `about`, and before `config`, the root flags, `complete` nodes and the first `cmd`. Loss accepted: a reader of the raw KDL finds a command's codes after its arguments, not near its help.
- Conformance case ids: `usage.program-exits`, `usage.manual-entry`, `usage.from-definitions` and `usage.program-env` are amended in place, which the spec allows because nothing is released. Two cases are new: `usage.command-exit-codes` (phase-01) and `exits.labels-required` (phase-02). Both go in a new array, `exitCodeCases`, spread right after `manualEntryCases` and before `gainCases`, so `case-ids.test.ts`, which requires the gain cases to end the table, still holds. Loss accepted: an amended id now asserts something other than what it first asserted, but a runner in another language keeps the same test names.
- The test programs (the conformance helpers in `cases.ts`, `todos.ts`, `argv-program.ts` and the like) derive their labels from their commands' `declaredCodes`, walking groups, with a generic label per code. Loss accepted: a helper's labels are generic text, and a helper cannot itself catch a missing label. The explicit type-level and run-time tests prove that instead.

## Arbitrated questions

### q-type-tests — How are the type errors of a program without its labels tested (ac-labels-type-checked), given that `@ts-expect-error` and type assertions are closed by the lint?

- expect-type-of — vitest's `expectTypeOf` assertions in `src/internal/define.test.ts` against `Parameters<typeof defineProgram<readonly [typeof build]>>[0]`, judged by the existing type check — abandons: A check of a written `defineProgram(...)` call and its diagnostic. The test proves that the parameter type refuses each shape, not the text or the site of the error a program author reads.
- tsc-fixtures — A medium test that writes each program to a temporary project and runs the pinned TypeScript compiler on it, asserting one diagnostic per refused program — abandons: Speed and self-containment. Every test run spawns the TypeScript 7 compiler, and the fixtures are strings outside the type-checked project, so a rename breaks them only when the test runs.

Recommendation: expect-type-of — `expectTypeOf` ships with vitest, which the repository already uses (and its lint already prefers it), so it adds no dependency or process. The type check judges it on every phase. Asserting against `defineProgram`'s own instantiated parameter tests the real signature: a parameter that refuses the shape is a call that does not compile. The diagnostic's wording is TypeScript's, so pinning it would add brittleness without adding any guarantee.

Decision: expect-type-of — by operator (Rémy Loubradou), 2026-12-22
Why: The recommendation: the type check judges defineProgram's own parameter on every phase, with no added tool; the diagnostic's wording is TypeScript's. Advocate: The strongest case for tsc-fixtures: it checks a real written defineProgram call and the diagnostic an author reads, so it catches a signature that is accepted by the parameter type but reads badly at the call site. Principles: C1, C4, P3. Reversibility: cheap. Revised: none. Phase: phase-02.

## Decision log

- 2026-12-22 q-type-tests decided expect-type-of — operator (Rémy Loubradou)

---

## phase-01 — The usage spec writes exit codes as exit_code nodes {#phase-01-spec-nodes}

**Recommended model:** claude-sonnet-5-5
**Recommended effort:** medium

`<program> --usage-spec` writes each command's codes as `exit_code <code> "<label>"` nodes in the command's block, with no `Exit codes:` list in `long_help` or `help_md`, and writes the program's `refused` and `defect` codes as two root `exit_code` nodes in place of the root's `after_long_help` text. usage's Markdown generator then renders the codes as Exit Status tables, and its JSON gives them as `exit_codes`. `--help` is unchanged.

### Detailed instructions

- In `src/internal/usage.ts`, delete `exitCodesText`. `tailOf(command)` then gives only the topics (`### <name>\n\n<text>` each) and no longer takes the codes. `longHelpOf` and `helpMdOf` keep their logic. A command with no help, manual or topic then gets no `long_help` (its line is `cmd <name> help="<summary>"`), and a command with a manual but no topic gets `help_md` equal to the manual.
- Add a function, for example `exitCodeNodes(depth, codes)`, that writes one `node(depth, `exit_code ${code} ${quoted(label)}`)` per `LabelledExitCode`, in the order `exitCodesOf` gives (ascending, each once). The label must go through `quoted`, the same escaping every other spec string gets (`\"`, `\\`, `\n`, ...).
- In `commandNode`, compute `const codes = exitCodesOf(writing, command)` once. Append `...exitCodeNodes(depth + 1, codes ?? [])` as the last children of the command's block, after `argNodes`. Until phase-02, `codes` is `undefined` for a program without `exitLabels`, which writes no node.
- Write no `exit_code` node in a group's block (`entryNode`'s group branch) or in the help command's tree (`helpTreeNode`, `helpEntryLines`): only `commandNode` writes them.
- Replace `exitsNode` with a function that returns two root lines: `exit_code ${program.exits.refused} ${quoted("refused: an unknown command, an undeclared argument or option, an input that does not decode")}`, then `exit_code ${program.exits.defect} ${quoted("defect: what no command declared, a bug")}`. In `usageSpec`, spread them where `exitsNode(program)` stood (after the `about` line, before `configNode`). No root `after_long_help` is written any more. Update `usageSpec`'s doc comment.
- Keep `exitCodesOf` (`src/internal/shapes.ts`) as the one source for the help's block and the nodes. Do not compute codes or labels anywhere else. You may adjust its doc comment, which still says "the usage spec's long help".
- In `src/contracts/command.ts`, update the `CommandDef.manual` doc comment: `help_md` is the manual entry followed by the command's topics, and the exit codes are `exit_code` nodes, not part of `help_md`. Where `Program.exitLabels`'s comment describes the spec, say the same. Change no type in this phase.
- In `src/internal/conformance/cases.ts`, amend these cases (the package is unreleased, so editing them is allowed): (a) `usage.program-exits`: the root holds `exit_code ${REFUSED} "refused: ..."` immediately followed by `exit_code ${DEFECT} "defect: ..."`, both before `firstCommand(spec)`, and no root line starts with `after_long_help`. (b) `usage.from-definitions`: the header check that reads `head[6]` for `after_long_help ` now expects the two root `exit_code` lines in that position (widen the slice). (c) `usage.program-env`: the `config` block follows the root's last `exit_code` line, not `after_long_help`. (d) `usage.manual-entry`: `manualTail` expects `long_help="Builds the site.\n\n### links\n\nEvery link is followed." help_md="Writes the site.\n\n### links\n\nEvery link is followed."` on `build`'s line, with no `Exit codes:` (its program keeps `exitLabels: { 0: "built" }`). Update each amended case's comment.
- Add a conformance case `usage.command-exit-codes` in a new `const exitCodeCases: readonly Case[]`, spread in `cases` right after `...manualEntryCases` and before `...gainCases`. It calls the runner with `--usage-spec` and checks, each through its own `defineProgram` with `exitLabels`: (1) labels `{ 0: "the site was built", 3: "a link is broken" }` with `build` declaring `exits: { BrokenLink: 3 }`: exit 0, and `build`'s block holds exactly `exit_code 0 "the site was built"` then `exit_code 3 "a link is broken"` and no other `exit_code`. (2) A command with two exits sharing code 5 and a verdict code 4: its block holds exactly the `exit_code` nodes 0, 4 and 5, in that order, once each. (3) A label for 0 containing a double quote, a backslash and a newline is written escaped (`\"`, `\\`, `\n`). (4) With `helpCommand: true`, a group `site` holding `build`, and `build` declaring a topic: the `site` block's own children (not those of the nested `build` block) and the `cmd help` tree hold no `exit_code`, while `build`'s block does. (5) A command with a summary and nothing else: its line is `cmd <name> help="<summary>"` with no `long_help` or `help_md`. Write small helpers to read a block's own children and its `exit_code` lines if `blockOf` does not already give them.
- Update the runner tests that pinned the old texts. In `src/internal/runner/help-topics.test.ts` (the usage-spec assertions near line 220), `tour`'s line loses the `Exit codes:` list from its `long_help` and its block gains `exit_code 0 "success"`, `exit_code 4 "gate failure"` and `exit_code 13 "awaiting review"` as last children. `sweep`'s line becomes `cmd sweep help="Sweep the floors"` with no `long_help`. In `src/internal/runner/manual-entry.test.ts`, the `test.each` table of tails no longer holds the list: the tails are the topics alone, or nothing.
- In `src/internal/runner/usage.test.ts`, add a test that runs the real `usage generate json` (the existing `parsedByUsage`/`siteReadByUsage` pattern) on a labelled program's spec. It checks that usage reads the command's codes as its `exit_codes` and the root's `refused` and `defect` as the root's `exit_codes`. Extend the decoding schema only by the fields read, and look at the actual JSON shape usage 7.5.0 prints before you write the schema.
- Create `src/internal/runner/exit-codes.test.ts` (the `call` helper with the commander runner and memory io, as `help-topics.test.ts` uses it). Test (a): a program with `exitLabels: { 0: "the site was built", 3: "a link is broken" }` and `build` with `exits: { BrokenLink: 3 }`: `build --help` exits 0 and its out contains `Exit codes:\n  0  the site was built\n  3  a link is broken`. Test (b): a program of several commands with different exits and verdicts (including a shared code, a verdict code and a code of two digits, so the padding varies). For each command, the (code, label) pairs read from its `--help` `Exit codes:` block (the lines after `Exit codes:` up to the blank line, split on the run of spaces after the code) equal, in order, the pairs read from its block's `exit_code` nodes in `--usage-spec`.

### Planned files to create

- `src/internal/runner/exit-codes.test.ts`

### Planned files to edit

- `src/internal/usage.ts`
- `src/contracts/command.ts`
- `src/internal/conformance/cases.ts`
- `src/internal/runner/help-topics.test.ts`
- `src/internal/runner/manual-entry.test.ts`
- `src/internal/runner/usage.test.ts`

### Optional files that may be edited

- `src/internal/shapes.ts`
- `src/internal/conformance/manual-entry.test.ts`
- `src/internal/conformance/case-ids.test.ts`
- `src/internal/runner/help.test.ts`
- `src/internal/runner/program-gains.test.ts`

### Boundary contracts

Producer `usageSpec` (`src/internal/usage.ts`), consumer the `usage` CLI 7.5.0 and any reader of the spec. The shape between them is a child node `exit_code <integer> "<KDL string>"` under a command's `cmd` block, and the same at the root. Producer `exitCodesOf` (`src/internal/shapes.ts`), consumers `usageSpec` and the commander adapter's `exitCodesBlock`: one ordered list of `{ code, label }`, read by both and never recomputed.

### Test strategy

- a labelled command's block holds exit_code 0 then exit_code 3 with their labels, and no other exit_code node — small · example · expected KDL lines in usage.command-exit-codes · in-phase · ac-command-nodes
- two exits sharing code 5 and a verdict code 4 give exactly the nodes 0, 4 and 5, ascending, each once — small · boundary · expected node list in usage.command-exit-codes · in-phase · ac-codes-once-ascending
- a label holding a double quote, a backslash and a newline is written escaped as the spec's other strings — small · example · the escaped text \" \\ \n in the exit_code 0 line · in-phase · ac-label-quoted
- a group's own children and the cmd help tree hold no exit_code node while the command's block does — small · example · a scan of the spec's block lines in usage.command-exit-codes · in-phase · ac-groups-and-help-tree
- long_help and help_md carry the help or manual then the topic, and neither holds Exit codes: — small · example · build's cmd line byte for byte in the amended usage.manual-entry · in-phase · ac-texts-without-list
- a command with only a summary gets help= and no long_help or help_md property — small · boundary · the expected cmd line · in-phase · ac-no-tail-no-long-help
- the root holds exit_code refused then exit_code defect with the library's sentences, before the first cmd — small · example · expected root lines in the amended usage.program-exits · in-phase · ac-root-nodes
- no root line starts with after_long_help — small · example · absence of the line in usage.program-exits and usage.from-definitions · in-phase · ac-no-root-text
- build --help still prints its Exit codes: block as before the change — small · example · the block text as written before the change · in-phase · ac-help-unchanged
- for every command, the (code, label) pairs of its exit_code nodes equal in order those of its --help Exit codes: block — small · table · the same command's --help block read back · in-phase · ac-help-and-spec-agree
- usage 7.5.0 reads a command's nodes as its exit_codes and the root's as the root's exit_codes — medium · example · usage generate json output · in-phase

### Implementation order

1. `src/internal/usage.ts`: tail without the list, the command nodes, the root nodes.
2. Doc comments in `src/contracts/command.ts` (and `shapes.ts` if touched).
3. Amend the four conformance cases, then add `usage.command-exit-codes` in `exitCodeCases`.
4. Update `help-topics.test.ts` and `manual-entry.test.ts`, then add the usage-CLI test in `usage.test.ts`.
5. Create `src/internal/runner/exit-codes.test.ts`.

### Excluded scope

- Making `exitLabels` required, the type parameter for codes, and the runner's stop for a program without labels (phase-02).
- Any change to the `--help` `Exit codes:` block or to `exitCodesBlock` in `src/adapters/commander.ts`.
- Labelling programs that declare no `exitLabels` today (phase-02).
- README and roadmap (phase-03).
- How usage orders root codes in its Markdown tables, and its man page.

### Verification

The conformance suite holds with the amended `usage.program-exits`, `usage.manual-entry`, `usage.from-definitions` and `usage.program-env` and the new `usage.command-exit-codes`. The new usage-CLI test shows `usage generate json` giving the command's and the root's `exit_codes`. `exit-codes.test.ts` shows the help block unchanged and in agreement with the nodes. A grep of `src/` finds no `after_long_help` written at the root and no `Exit codes:` built in `src/internal/usage.ts`.

### Expected handoff content

The names and signatures of the new node-writing functions in `src/internal/usage.ts`, and where the root and command nodes sit. The ids of the amended and new conformance cases and the name of the `exitCodeCases` array. The JSON field names usage 7.5.0 prints for command and root exit codes, as read in `usage.test.ts`. Any pinned help or spec expectation you had to change beyond the files listed. Every deviation from the planned file lists, with its reason.

### Commit subject

`feat(usage): write exit codes as exit_code nodes`

### Commit body

A command's codes, from exitCodesOf, are now exit_code nodes at the end of its block in the usage spec, and the Exit codes: list leaves long_help and help_md. The program's refused and defect codes become two root exit_code nodes in place of the root's after_long_help text. usage renders them as Exit Status tables and gives them as exit_codes in its JSON. --help keeps its Exit codes: block unchanged.

The conformance cases that pinned the old text (usage.program-exits, usage.manual-entry, usage.from-definitions, usage.program-env) are amended, which the unreleased package allows. usage.command-exit-codes pins the nodes.

---

## phase-02 — Every program labels its exit codes {#phase-02-labels-required}

**Recommended model:** claude-opus-5-5
**Recommended effort:** high
**Assignment reason:** The phase designs type-level machinery no code in the repository shows yet: a code type parameter threaded through the public Command and Group types, inferred as literals by defineCommand without breaking the inference of the error tags, and checked by defineProgram. It also has to keep the variance the runner relies on, across many files.

`defineProgram` refuses, at type checking, a program that does not declare in `exitLabels` a label for 0 and for every code its commands declare. The runner stops, with its `defect` code, a program that bypasses the types without a label, including one with no `exitLabels` at all. Every program in the repository declares its labels, so every command's `--help` shows its `Exit codes:` block and every command's block in the spec holds its `exit_code` nodes.

### Detailed instructions

- Types (`src/contracts/command.ts`, `src/internal/define.ts`): give `CommandDef` a last type parameter for the command's codes, for example `X extends ExitCode = ExitCode`, and carry it in `Command<R, P, X>` and `Group<R, P, X>` (defaults keep every existing use compiling). `defineCommand` (the function `expecting<P>()` returns) must infer `X` as the literal union of the values of `exits` and the numeric keys of `verdicts`: `{ BrokenLink: 3 }` gives `3`, and `{ 4: pred }` gives `4`. Keep the existing guarantees: `exits` still asks for every error tag of `E` and no other, `OutputRequired` still applies, and `E` is still inferred from `run`. Write a type such as `CodesOf<C>` that gives the codes of a command or group (a group: the union over its entries).
- `defineGroup` returns a `Group` carrying the union of its entries' codes. `defineProgram`'s `ProgramDeclared` turns `exitLabels` into a required key typed `Readonly<Record<0 | CodesOf<C[number]>, string>> & Readonly<Record<number, string>>`, so that a missing label is an error and an extra one is allowed. For commands typed as a plain `Command` (codes `number`), this asks only for the key. Make `Program.exitLabels` required in the contract (`src/contracts/command.ts`) and rewrite its doc comment: 0 and every declared code, shown in `--help`'s `Exit codes:` block and written as the spec's `exit_code` nodes; an object past the types without a label stops the program with its `defect` code.
- Check the variance: a `Command<R, P, 3>` must still stand where a `Command<any>` or a `Command<unknown>` is read (`Program.commands`, the runner, `usageSpec`, the catalogue), and a `verdicts` record with literal keys must still fit `Readonly<Record<number, ...>>`. Export a new type from `src/index.ts` only if a consumer needs it (Knip runs strict on production exports). Add no `any` outside the two files `.oxlintrc.json` already exempts.
- Runner (`src/internal/runner/run.ts`, `exitLabelMissing`): a program with no labels is no longer exempt. With `exitLabels` absent, read the labels as `{}`, so the first command in program order reports its code 0: `error: <command> answers 0, which the program's exit labels do not name`, with the `defect` code, before anything answers. Read the possibly absent key through a parameter typed `{ readonly exitLabels?: Readonly<Record<number, string>> }`, as `exitCodesOf` does, rather than with any assertion. `exitCodesOf` keeps its parameter type and logic.
- Type-level tests in `src/internal/define.test.ts`, with vitest's `expectTypeOf` (no `@ts-expect-error`, no type assertion: both are closed by the lint). Define `build` with `exits: { BrokenLink: 3 }` (a `Data.TaggedError` it fails with), and let `Declared = Parameters<typeof defineProgram<readonly [typeof build]>>[0]`. Assert that a program shape with no `exitLabels`, one whose labels lack 0, and one whose labels lack 3 each `.not.toExtend<Declared>()`, while the shape labelling 0 and 3 `.toExtend<Declared>()`. Also assert that a group holding `build` passes its code 3 to the program. Put the assertions inside a `test(...)` so vitest collects the file. These assertions are judged by the type check, not by the test run. If the operator decides `q-type-tests` differently, follow that decision.
- Add the conformance case `exits.labels-required` to `exitCodeCases` in `src/internal/conformance/cases.ts` (the array phase-01 created, before `gainCases`). Case (a): a labelled program copied with `{ ...program }`, `exitLabels` deleted with `Reflect.deleteProperty`, and one of its commands called. Case (b): a program whose commands are plain `Command`s, with `exitLabels: { 0: "built" }` while a command declares code 3. In each, the call exits with the program's `defect` code, stderr names the command and the unlabelled code, and no `run` is called.
- Label every program in the repository. In `cases.ts`, give the program-building helpers (`program`, `programWith`, `programOf`, `envProgram`, `manualTailed`, and any other `defineProgram` call) an `exitLabels` built by a small helper that walks the entries (groups through `commands`) and labels each code `declaredCodes` gives. Do the same for `src/internal/runner/testing/todos.ts` (`programOf`) and `src/internal/testing/property/argv-program.ts`, and for every inline `defineProgram` in the runner tests and `src/adapters/process-io.test.ts`. Give `examples/greet.ts` real labels (for example 0 and 3). A shared helper for the runner tests may go in `src/internal/runner/testing/labels.ts`.
- Fix the tests that the labels change. Every command's `--help` now ends its options with an `Exit codes:` block, and every command's spec block ends with `exit_code` nodes. Update each expectation that pinned an exact help text or an exact command block by adding exactly the block or the nodes, nothing else. In `help-topics.test.ts`, make `houseOf`'s labels required, and replace `lists no exit code when the program labels none` with the run-time stop of a program whose labels were deleted. In `manual-entry.test.ts`, drop the `exitLabels: undefined` row and make the labels required in `siteOf`. Check the cases that compare two helps to each other (for example `help` against `--help`): they should still hold.
- Run the whole test suite, the type check, Oxlint and Knip locally. Add no baseline entry and no disable comment. If a lint finding appears on the new types, change the code, not the baseline.

### Planned files to create

- (none)

### Planned files to edit

- `src/contracts/command.ts`
- `src/internal/define.ts`
- `src/internal/define.test.ts`
- `src/internal/runner/run.ts`
- `src/internal/conformance/cases.ts`
- `src/internal/runner/help-topics.test.ts`
- `src/internal/runner/manual-entry.test.ts`
- `src/internal/runner/testing/todos.ts`
- `src/internal/testing/property/argv-program.ts`
- `examples/greet.ts`
- `src/adapters/process-io.test.ts`
- `src/internal/runner/groups.test.ts`
- `src/internal/runner/lifecycle-gains.test.ts`
- `src/internal/runner/manual-entry-stop.test.ts`
- `src/internal/runner/outcomes.test.ts`
- `src/internal/runner/policies.test.ts`
- `src/internal/runner/program-gains.test.ts`
- `src/internal/runner/repeatable-flags.test.ts`
- `src/internal/runner/run-session-gains.test.ts`
- `src/internal/runner/samples.test.ts`
- `src/internal/runner/usage.test.ts`

### Optional files that may be edited

- `src/internal/runner/testing/labels.ts`
- `src/internal/shapes.ts`
- `src/index.ts`
- `src/index.test.ts`
- `src/internal/catalogue.ts`
- `src/internal/usage.ts`
- `src/adapters/commander.ts`
- `src/internal/runner/exit-codes.test.ts`
- `src/internal/runner/help.test.ts`
- `src/internal/runner/json.test.ts`
- `src/internal/runner/catalogue.test.ts`
- `src/internal/runner/never-exits.test.ts`
- `src/internal/runner/stdin-flag.test.ts`
- `src/internal/runner/undeclared.test.ts`
- `src/internal/runner/faulty-runners.test.ts`
- `src/internal/runner/argv-inputs.test.ts`
- `src/internal/runner/cli-arguments.property.test.ts`
- `src/internal/testing/property/argv-inputs.ts`
- `src/internal/testing/rename-todo.ts`
- `src/internal/conformance/text-mode.test.ts`
- `src/internal/conformance/environment.test.ts`
- `src/internal/conformance/suite.test.ts`
- `src/internal/conformance/contract-only.test.ts`
- `src/internal/conformance/case-ids.test.ts`

### Boundary contracts

Producer `defineCommand` and `defineGroup`, consumer `defineProgram`: a command or group carries its codes as a literal union type, and `defineProgram` asks for a label for `0 | codes`. Producer the program author, consumer the runner and `exitCodesOf`: `Program.exitLabels` is a record from code to label, required by the contract. The runner treats an absent record as empty and stops with the `defect` code. Consumer conformance runners in other languages: `exits.labels-required` is a new id they name their test after.

### Test strategy

- a defineProgram with no exitLabels, with labels lacking 0, or with labels lacking 3 is a type error, and the program labelling 0 and 3 type-checks — small · table · expectTypeOf against defineProgram's instantiated parameter, judged by the type check · in-phase · ac-labels-type-checked
- a group passes its commands' codes to defineProgram, and exits still asks for every error tag and no other — small · example · expectTypeOf on defineGroup's and defineCommand's results · in-phase
- a program past the types, without exitLabels or without a declared code's label, exits with its defect code, names the command and the code on stderr, and runs nothing — small · example · the exits.labels-required conformance case's verdict · in-phase · ac-missing-label-stops
- every program in the repository labels its codes, so no test or conformance case expects a program without labels to run — small · smoke · every conformance case held and the runner tests green · in-phase

### Implementation order

1. The codes type parameter in `src/contracts/command.ts`, `CodesOf`, and `exitLabels` required in `Program`.
2. `defineCommand`, `defineGroup` and `defineProgram` in `src/internal/define.ts`, then the type-level tests in `define.test.ts`.
3. `exitLabelMissing` in `run.ts`.
4. The labelling helpers in `cases.ts`, `todos.ts` and `argv-program.ts`, then `exits.labels-required`.
5. Label each remaining `defineProgram` (tests, `examples/greet.ts`), then fix the help and spec expectations the labels change.

### Excluded scope

- Any change to what the usage spec writes or to the `--help` block (done in phase-01, untouched here).
- Labelling `refused` and `defect` through `exitLabels`: their meanings stay the library's sentences.
- `declaredCodes`: which codes a command declares does not change.
- README and roadmap (phase-03).
- `usageSpec` refusing what the runner refuses (a separate roadmap item).

### Verification

`define.test.ts`'s `expectTypeOf` assertions compile: the program without labels, the one without 0 and the one without 3 are refused, and the complete one is accepted. Deleting the label for 3 from the complete shape makes the type check fail, which you can confirm locally and then revert. `exits.labels-required` holds for both bypasses. Grepping `defineProgram(` across `src/`, `examples/` and the tests finds no call without `exitLabels`.

### Expected handoff content

The new type parameter's name and position on `CommandDef`, `Command` and `Group`, the `CodesOf` type and where it lives, and the exact type of `exitLabels` in `ProgramDeclared` and in `Program`. The new wording of `exitLabelMissing` for a program without labels, if it changed. The labelling helper(s) and where they live. Every test or conformance expectation amended because help or spec output gained the block or the nodes, with the case id or test name. Every deviation from the planned file lists, with its reason.

### Commit subject

`feat(program): require a label for 0 and every declared exit code`

### Commit body

defineCommand and defineGroup carry a command's codes as a literal type, and defineProgram asks exitLabels for a label for 0 and for each of them, so a program missing one no longer type-checks. Program.exitLabels is required in the contract. A program that bypasses the types without its labels, or with no exitLabels at all, is stopped by the runner with its defect code, naming the command and the code (exits.labels-required).

Every program in the repository now labels its codes. Every command's --help therefore shows its Exit codes: block, and every command's block in the usage spec holds its exit_code nodes.

---

## phase-03 — README and roadmap for exit codes in the spec {#phase-03-docs}

**Recommended model:** claude-sonnet-5-5
**Recommended effort:** medium

The README tells a program author where each command's exit codes appear: the Exit Status table of the generated reference, after the program's own codes, while `--help` keeps its `Exit codes:` block. Its `hello` example declares `exitLabels`, as every program now must. The roadmap ticks `exit-codes-in-the-spec`.

### Detailed instructions

- In `README.md`, section "A command's example": add `exitLabels` to the `hello` program (`defineProgram({ ..., exits: { refused: 2, defect: 70 }, exitLabels: { 0: "<label>", 3: "<label>" }, commands: [greet] })`). Its labels must name 0 and `greet`'s code 3 (for example "greeted" and "no one by that name"). Keep `examples/greet.ts`'s labels and the README's in agreement if they show the same program. Add one sentence near the example: a program labels 0 and every code its commands declare, and the type checker refuses a program that does not.
- In `README.md`, section "A command's texts", rewrite the paragraph after the `usage generate md` snippet ("The reference opens `site build` with the manual entry, followed by its exit codes when the program labels them ..."). Per the spec's docs page: the reference opens `site build` with the manual entry, then its topics. The codes the program labels in `exitLabels`, which every program declares, appear as the entry's Exit Status table, after the program's own `refused` and `defect` codes, which usage lists first. `site build --help` still ends with its `Exit codes:` block. Keep the README's voice: short declarative sentences, no marketing.
- In `docs/roadmap.md`, tick the item: `- [x] **`exit-codes-in-the-spec`** (<date>) — ...`, in the form the `manual-entry` line above it uses, with the date the phase runs. Keep its description.
- Touch no code. Use the formatter's output for both Markdown files (`oxfmt`).

### Planned files to create

- (none)

### Planned files to edit

- `README.md`
- `docs/roadmap.md`

### Optional files that may be edited

- `examples/greet.ts`

### Test strategy

- (none)

### Implementation order

1. README's `hello` example and its sentence on labels.
2. README's "A command's texts" paragraph.
3. The roadmap's tick.

### Excluded scope

- Any change under `src/`.
- Moving `docs/briefs/exit-codes-in-the-spec.md` or the spec to an archive, or pruning the roadmap: the maintainer does that.
- Release notes and the version: `first-release` is a separate item.

### Verification

The README's `hello` program declares `exitLabels` covering 0 and 3, and its "A command's texts" paragraph says the reference shows the codes as the entry's Exit Status table, after the program's `refused` and `defect`, with `--help` keeping its block. The roadmap shows `exit-codes-in-the-spec` ticked with its date. Both files are formatted.

### Expected handoff content

The final text of the rewritten README paragraph and of the labels in the `hello` example, and the date written on the roadmap line. Any deviation from the planned file lists, with its reason.

### Commit subject

`docs: say where a command's exit codes appear in the reference`

### Commit body

The README's hello program declares its exitLabels, as every program now must. "A command's texts" says that the generated reference shows a command's labelled codes as the entry's Exit Status table, after the program's own refused and defect codes, and that --help keeps its Exit codes: block. The roadmap ticks exit-codes-in-the-spec.
