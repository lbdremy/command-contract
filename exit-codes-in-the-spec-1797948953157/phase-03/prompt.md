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
- phase-02 — Every program labels its exit codes
  create: (none)
  edit: `src/contracts/command.ts`, `src/internal/define.ts`, `src/internal/define.test.ts`, `src/internal/runner/run.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/help-topics.test.ts`, `src/internal/runner/manual-entry.test.ts`, `src/internal/runner/testing/todos.ts`, `src/internal/testing/property/argv-program.ts`, `examples/greet.ts`, `src/adapters/process-io.test.ts`, `src/internal/runner/groups.test.ts`, `src/internal/runner/lifecycle-gains.test.ts`, `src/internal/runner/manual-entry-stop.test.ts`, `src/internal/runner/outcomes.test.ts`, `src/internal/runner/policies.test.ts`, `src/internal/runner/program-gains.test.ts`, `src/internal/runner/repeatable-flags.test.ts`, `src/internal/runner/run-session-gains.test.ts`, `src/internal/runner/samples.test.ts`, `src/internal/runner/usage.test.ts`
- phase-03 — README and roadmap for exit codes in the spec ← current phase
  create: (none)
  edit: `README.md`, `docs/roadmap.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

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

## Previous phase handoff

## What was delivered

- CommandDef, Command and Group in src/contracts/command.ts carry a command's exit codes as a last type parameter X (default ExitCode), and the new exported type CodesOf reads them from a command or a group.
- defineCommand (and defineCommand.expecting) infers the codes as literals from exits values and verdicts keys and refuses an exits key naming no error of the run; defineGroup unions its entries' codes; defineProgram requires exitLabels covering 0 and every declared code (src/internal/define.ts).
- Program.exitLabels is required in src/contracts/command.ts, and exitLabelMissing in src/internal/runner/run.ts reads absent labels as {}, so a program past the types without labels stops with its defect code on the first command's 0.
- The conformance case exits.labels-required in src/internal/conformance/cases.ts (exitCodeCases) checks that a program without exitLabels, and one missing a code's label, end with defect naming the command and code before anything runs.
- Type-level tests with vitest expectTypeOf in src/internal/define.test.ts cover the codes a definition carries, the labels a program must declare (including through a group), and exits keys; the test helper labelsOf in src/internal/runner/testing/labels.ts labels every code of plain Command lists.

## Key decisions and why

- Codes are inferred through exits itself, a homomorphic mapped type { readonly [K in keyof XS]: XS[K] } (XS), plus verdicts keys (XV), not through Record<E["_tag"], X>. — TypeScript infers nothing through Record<E["_tag"], X>: its mapped constraint is not a bare type parameter, so the codes came out never.
- ExitsNamed refuses a stray exits key through a required, descriptively named key ("a key of exits names no error its run fails with"), and is vacuous when the run fails with nothing (E = never). — A conflicting value would reduce the whole definition to never and give unreadable errors; and when E is never, the first inference pass would otherwise fail on its default and collapse E, while a run failing with nothing has always accepted any exits keys.
- defineCommand returns Command<R, P, NoInfer<codes>>. — A command written inline in defineProgram({ commands: [...] }) would otherwise take its codes from the contextual return type and infer number, which makes every label optional.
- defineGroup's constraint is readonly (Command<any, any, any> | Group<any, any, any>)[], and its return is Group<Services, Expected, CodesOf<C[number]>>. — With the default X the literal-coded entries' group was not assignable to its return; an overload was tried instead and dropped for a prefer-readonly-parameter-types finding.
- The released conformance case help.environment was amended: a command's help now ends with its environment line, a blank line, and the Exit codes block (helper environmentTail replaced lastLine). — Every program must now label 0, so every command's help ends with an Exit codes block and the old last-line check could no longer hold; the maintainer should confirm this edit against the never-edit-a-released-case rule.
- The label helpers (labelsOf in src/internal/runner/testing/labels.ts and a private copy in cases.ts) read exits values and verdicts keys directly instead of calling declaredCodes. — A readonly structural parameter avoids prefer-readonly-parameter-types findings, and the conformance suite stays free of runner imports.

## Exact locations (file paths and exported names)

- src/contracts/command.ts — CommandDef, Command, Group, CodesOf, Program, Shown
- src/internal/define.ts — defineCommand, defineGroup, defineProgram
- src/internal/runner/run.ts — exitLabelMissing
- src/internal/runner/testing/labels.ts — labelsOf
- src/internal/conformance/cases.ts — exits.labels-required, help.environment
- examples/greet.ts — exitLabels

## What a reader needs to know

- A command typed as plain Command (codes number) gets no label check from the types: defineProgram then asks only for a label for 0, and a missing code's label is caught only at run time by exitLabelMissing, with the defect code.
- A run that fails with no error (E = never) still accepts any exits keys, as before this phase; ExitsNamed only refuses stray keys when the run has at least one error tag.
- The exitLabelMissing message is unchanged: 'error: <cmd> answers <code>, which the program's exit labels do not name', and it names the first command in program order that answers an unlabelled code.
- The README (the hello example and the paragraph on a command's texts) and docs/roadmap.md are not updated: they belong to phase-03, and the README's hello example no longer compiles as written without exitLabels.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to edit
- [x] src/contracts/command.ts
- [x] src/internal/define.ts
- [x] src/internal/define.test.ts
- [x] src/internal/runner/run.ts
- [x] src/internal/conformance/cases.ts
- [x] src/internal/runner/help-topics.test.ts
- [x] src/internal/runner/manual-entry.test.ts
- [x] src/internal/runner/testing/todos.ts
- [x] src/internal/testing/property/argv-program.ts
- [x] examples/greet.ts
- [x] src/adapters/process-io.test.ts
- [x] src/internal/runner/groups.test.ts
- [x] src/internal/runner/lifecycle-gains.test.ts
- [x] src/internal/runner/manual-entry-stop.test.ts
- [x] src/internal/runner/outcomes.test.ts
- [x] src/internal/runner/policies.test.ts
- [x] src/internal/runner/program-gains.test.ts
- [x] src/internal/runner/repeatable-flags.test.ts
- [x] src/internal/runner/run-session-gains.test.ts
- [x] src/internal/runner/samples.test.ts
- [x] src/internal/runner/usage.test.ts

### Optional files touched
- src/internal/runner/testing/labels.ts
- src/internal/runner/faulty-runners.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-03",
  "title": "README and roadmap for exit codes in the spec",
  "model": "claude-sonnet-5-5",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-03-docs",
  "plannedFilesToCreate": [],
  "plannedFilesToEdit": [
    "README.md",
    "docs/roadmap.md"
  ],
  "optionalFilesToEdit": [
    "examples/greet.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "docs: say where a command's exit codes appear in the reference",
    "body": "The README's hello program declares its exitLabels, as every program now must. \"A command's texts\" says that the generated reference shows a command's labelled codes as the entry's Exit Status table, after the program's own refused and defect codes, and that --help keeps its Exit codes: block. The roadmap ticks exit-codes-in-the-spec."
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