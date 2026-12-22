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

- phase-01 — The usage spec writes exit codes as exit_code nodes ← current phase
  create: `src/internal/runner/exit-codes.test.ts`
  edit: `src/internal/usage.ts`, `src/contracts/command.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/help-topics.test.ts`, `src/internal/runner/manual-entry.test.ts`, `src/internal/runner/usage.test.ts`
- phase-02 — Every program labels its exit codes
  create: (none)
  edit: `src/contracts/command.ts`, `src/internal/define.ts`, `src/internal/define.test.ts`, `src/internal/runner/run.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/help-topics.test.ts`, `src/internal/runner/manual-entry.test.ts`, `src/internal/runner/testing/todos.ts`, `src/internal/testing/property/argv-program.ts`, `examples/greet.ts`, `src/adapters/process-io.test.ts`, `src/internal/runner/groups.test.ts`, `src/internal/runner/lifecycle-gains.test.ts`, `src/internal/runner/manual-entry-stop.test.ts`, `src/internal/runner/outcomes.test.ts`, `src/internal/runner/policies.test.ts`, `src/internal/runner/program-gains.test.ts`, `src/internal/runner/repeatable-flags.test.ts`, `src/internal/runner/run-session-gains.test.ts`, `src/internal/runner/samples.test.ts`, `src/internal/runner/usage.test.ts`
- phase-03 — README and roadmap for exit codes in the spec
  create: (none)
  edit: `README.md`, `docs/roadmap.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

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

## Previous phase handoff

(no previous phase)

## Current phase

{
  "id": "phase-01",
  "title": "The usage spec writes exit codes as exit_code nodes",
  "model": "claude-sonnet-5-5",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-01-spec-nodes",
  "plannedFilesToCreate": [
    "src/internal/runner/exit-codes.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/internal/usage.ts",
    "src/contracts/command.ts",
    "src/internal/conformance/cases.ts",
    "src/internal/runner/help-topics.test.ts",
    "src/internal/runner/manual-entry.test.ts",
    "src/internal/runner/usage.test.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/shapes.ts",
    "src/internal/conformance/manual-entry.test.ts",
    "src/internal/conformance/case-ids.test.ts",
    "src/internal/runner/help.test.ts",
    "src/internal/runner/program-gains.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(usage): write exit codes as exit_code nodes",
    "body": "A command's codes, from exitCodesOf, are now exit_code nodes at the end of its block in the usage spec, and the Exit codes: list leaves long_help and help_md. The program's refused and defect codes become two root exit_code nodes in place of the root's after_long_help text. usage renders them as Exit Status tables and gives them as exit_codes in its JSON. --help keeps its Exit codes: block unchanged.\n\nThe conformance cases that pinned the old text (usage.program-exits, usage.manual-entry, usage.from-definitions, usage.program-env) are amended, which the unreleased package allows. usage.command-exit-codes pins the nodes."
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