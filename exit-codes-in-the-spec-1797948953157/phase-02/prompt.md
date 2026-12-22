# Execute one implementation phase

You are executing one phase of a multi-phase AI-assisted development workflow.

You must only execute the current phase.

Do not broaden the scope.
Do not anticipate future phases unless strictly necessary to avoid breaking the current phase.
Do not redesign unrelated parts of the system.
Do not add speculative features.
Do not change the planned commit message.
Do not run `git commit` yourself — phax commits your changes after gates pass.
Write `summary.md` inside `.phax-context/` (gitignored phax metadata folder), not at the worktree root.

## Source intent/spec document

(not provided — see the approved plan below)

## Approved plan: shared preamble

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

## Plan outline

- phase-01 — The usage spec writes exit codes as exit_code nodes
  create: `src/internal/runner/exit-codes.test.ts`
  edit: `src/internal/usage.ts`, `src/contracts/command.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/help-topics.test.ts`, `src/internal/runner/manual-entry.test.ts`, `src/internal/runner/usage.test.ts`
- phase-02 — Every program labels its exit codes ← current phase
  create: (none)
  edit: `src/contracts/command.ts`, `src/internal/define.ts`, `src/internal/define.test.ts`, `src/internal/runner/run.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/help-topics.test.ts`, `src/internal/runner/manual-entry.test.ts`, `src/internal/runner/testing/todos.ts`, `src/internal/testing/property/argv-program.ts`, `examples/greet.ts`, `src/adapters/process-io.test.ts`, `src/internal/runner/groups.test.ts`, `src/internal/runner/lifecycle-gains.test.ts`, `src/internal/runner/manual-entry-stop.test.ts`, `src/internal/runner/outcomes.test.ts`, `src/internal/runner/policies.test.ts`, `src/internal/runner/program-gains.test.ts`, `src/internal/runner/repeatable-flags.test.ts`, `src/internal/runner/run-session-gains.test.ts`, `src/internal/runner/samples.test.ts`, `src/internal/runner/usage.test.ts`
- phase-03 — README and roadmap for exit codes in the spec
  create: (none)
  edit: `README.md`, `docs/roadmap.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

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

## Previous phase handoff

## What was delivered

- src/internal/usage.ts writes each command's codes as exit_code nodes via exitCodeNodes(depth, codes), the last children of the command's block, and the root's refused and defect codes as two root nodes via exitsNodes(program), replacing after_long_help.
- tailOf(command) in src/internal/usage.ts gives topics only, so long_help and help_md no longer carry an Exit codes: list.
- Conformance: usage.command-exit-codes in the new exitCodeCases array (after manualEntryCases, before gainCases); usage.program-exits, usage.manual-entry, usage.root-header and usage.program-env amended in place.
- src/internal/runner/exit-codes.test.ts checks the --help Exit codes block is unchanged and agrees with the exit_code nodes; usage.test.ts reads them through the real usage CLI.

## Key decisions and why

- The header check the plan called usage.from-definitions was amended in the case usage.root-header — That is where the head[6] after_long_help check lives; it now expects the two root exit_code lines at head[6] and head[7].

## Exact locations (file paths and exported names)

- src/internal/usage.ts — usageSpec
- src/internal/conformance/cases.ts — exitCodeCases

## What a reader needs to know

- usage 7.5.0 JSON: a command's codes are exit_codes [{code, help}] under cmd.subcommands.<name>; the root's are top-level exit_codes, not under cmd.
- Until phase-02 makes exitLabels required, a program without exitLabels gets the two root nodes but no command nodes.
- Beyond the plan, the 64 refused / 70 defect assertion in usage.test.ts was updated to the exit_code text. The new conformance case builds its programs in parameter-free helpers to stay within the lint baseline.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/runner/exit-codes.test.ts

### Planned to edit
- [x] src/internal/usage.ts
- [x] src/contracts/command.ts
- [x] src/internal/conformance/cases.ts
- [x] src/internal/runner/help-topics.test.ts
- [x] src/internal/runner/manual-entry.test.ts
- [x] src/internal/runner/usage.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-02",
  "title": "Every program labels its exit codes",
  "model": "claude-opus-5-5",
  "effort": "high",
  "planMarkdownAnchor": "#phase-02-labels-required",
  "plannedFilesToCreate": [],
  "plannedFilesToEdit": [
    "src/contracts/command.ts",
    "src/internal/define.ts",
    "src/internal/define.test.ts",
    "src/internal/runner/run.ts",
    "src/internal/conformance/cases.ts",
    "src/internal/runner/help-topics.test.ts",
    "src/internal/runner/manual-entry.test.ts",
    "src/internal/runner/testing/todos.ts",
    "src/internal/testing/property/argv-program.ts",
    "examples/greet.ts",
    "src/adapters/process-io.test.ts",
    "src/internal/runner/groups.test.ts",
    "src/internal/runner/lifecycle-gains.test.ts",
    "src/internal/runner/manual-entry-stop.test.ts",
    "src/internal/runner/outcomes.test.ts",
    "src/internal/runner/policies.test.ts",
    "src/internal/runner/program-gains.test.ts",
    "src/internal/runner/repeatable-flags.test.ts",
    "src/internal/runner/run-session-gains.test.ts",
    "src/internal/runner/samples.test.ts",
    "src/internal/runner/usage.test.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/runner/testing/labels.ts",
    "src/internal/shapes.ts",
    "src/index.ts",
    "src/index.test.ts",
    "src/internal/catalogue.ts",
    "src/internal/usage.ts",
    "src/adapters/commander.ts",
    "src/internal/runner/exit-codes.test.ts",
    "src/internal/runner/help.test.ts",
    "src/internal/runner/json.test.ts",
    "src/internal/runner/catalogue.test.ts",
    "src/internal/runner/never-exits.test.ts",
    "src/internal/runner/stdin-flag.test.ts",
    "src/internal/runner/undeclared.test.ts",
    "src/internal/runner/faulty-runners.test.ts",
    "src/internal/runner/argv-inputs.test.ts",
    "src/internal/runner/cli-arguments.property.test.ts",
    "src/internal/testing/property/argv-inputs.ts",
    "src/internal/testing/rename-todo.ts",
    "src/internal/conformance/text-mode.test.ts",
    "src/internal/conformance/environment.test.ts",
    "src/internal/conformance/suite.test.ts",
    "src/internal/conformance/contract-only.test.ts",
    "src/internal/conformance/case-ids.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(program): require a label for 0 and every declared exit code",
    "body": "defineCommand and defineGroup carry a command's codes as a literal type, and defineProgram asks exitLabels for a label for 0 and for each of them, so a program missing one no longer type-checks. Program.exitLabels is required in the contract. A program that bypasses the types without its labels, or with no exitLabels at all, is stopped by the runner with its defect code, naming the command and the code (exits.labels-required).\n\nEvery program in the repository now labels its codes. Every command's --help therefore shows its Exit codes: block, and every command's block in the usage spec holds its exit_code nodes."
  }
}

## Protected paths

These files are the operator's decision. No phase may create, change, delete or rename them, by any tool or command.

- .oxlintrc.json
- .oxfmtrc.json
- knip.json
- *-baseline.json
- tsconfig.json
- tsconfig.build.json
- tsconfig.test.json
- vitest.config.ts
- src/package.test.ts
- mise.toml
- mise.lock
- .gitleaks.toml
- scripts/security/**
- scripts/package/**
- scripts/release/**
- steme.unit.json
- steme.workspace.json
- standard/**
- .github/**
- tsconfig-baseline.json
- oxlint-baseline.json
- knip-baseline.json
- phax.json

If a hole cannot be fixed in the code, leave the gate failing and explain the hole in your reply. Never accept it in a protected file, and never work around it.

## Execution rules

- Respect the current phase scope.
- Preserve existing behavior unless the spec explicitly changes it.
- Prefer small, coherent changes.
- Keep architectural boundaries explicit.
- Do not include unrelated refactors.
- Do not implement excluded scope.
- Do not move work from future phases into this phase unless required to keep the current phase coherent.
- Every deviation from the planned file lists (a planned file not touched, an unplanned (non-optional) file changed, a rename or a deletion) is justified after the gates, in the handoff turn.

## Gate

After each of your turns and before the gate, phax runs these before-gate steps, in order:

- format: pnpm format
- prune-tsconfig: run by phax alone; writes tsconfig-baseline.json
- prune-lint: run by phax alone; writes oxlint-baseline.json
- prune-dead-code: run by phax alone; writes knip-baseline.json

You may run a step's commands yourself, except those of a step run by phax alone.
A step run by phax alone is a protected writer: only it may change the files it writes. Never change them, and never run its command.

After this session ends, phax runs these gate steps, in order:

- local: pnpm typecheck
- local: pnpm exec tsc --showConfig -p tsconfig.json | pnpm holdline tsconfig check --base origin/main
- local: pnpm exec tsc --showConfig -p tsconfig.test.json | pnpm holdline tsconfig check --project tsconfig.test.json --base origin/main
- local: pnpm exec oxlint --type-aware --report-unused-disable-directives-severity=error -f json . | pnpm holdline oxlint check --base origin/main
- local: pnpm format:check
- local: pnpm test
  - on some files: pnpm test <files>
  - on your changes: pnpm test --changed
- structural: pnpm exec knip --production --strict --no-exit-code --reporter @lbdremy/holdline/knip-reporter | pnpm holdline knip check --report reports/knip-default.json --report - --base origin/main
- structural: steme audit --format phax

If a step fails, phax resumes this same session with its output and you fix it here.
While you work, check each change with the narrowest command that covers it.
A step's "on some files" and "on your changes" commands check part of what the step checks.
Replace a placeholder such as <files> with the files you choose. phax does not run these commands.
You need not run a whole gate step before finishing: the gate runs it.

## Required output

At the end, produce `.phax-context/summary.md`, a concise record of what happened in the phase.

The phase handoff is not written in this turn. Once the gates pass and phax commits the phase, it resumes this session for a separate handoff turn, in which you fill `.phax-context/handoff.json` through `phax handoff` commands.

`summary.md` should use this format:

# Phase summary

## Completed

## Decisions made

## Files changed

## Important constraints preserved

## Known limitations

## Follow-up for next phase