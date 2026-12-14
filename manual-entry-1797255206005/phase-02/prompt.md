# Execute one implementation phase

You are executing one phase of a multi-phase AI-assisted development workflow.

You must only execute the current phase.

Do not broaden the scope.
Do not anticipate future phases unless strictly necessary to avoid breaking the current phase.
Do not redesign unrelated parts of the system.
Do not add speculative features.
Do not change the planned commit message.
Do not run `git commit` yourself — phax commits your changes after gates pass.
Write `phase-handoff.md` and `summary.md` inside `.phax-context/` (gitignored phax metadata folder), not at the worktree root.

## Source intent/spec document

(not provided — see the approved plan below)

## Approved plan: shared preamble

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

## Plan outline

- phase-01 — The manual entry in the contract and the usage spec
  create: `src/internal/runner/manual-entry.test.ts`
  edit: `src/contracts/command.ts`, `src/internal/define.ts`, `src/internal/usage.ts`, `src/internal/runner/usage.test.ts`
- phase-02 — An empty manual entry stops the program ← current phase
  create: (none)
  edit: `src/internal/runner/run.ts`, `src/internal/runner/manual-entry.test.ts`
- phase-03 — Conformance cases, README and roadmap
  create: `src/internal/conformance/manual-entry.test.ts`
  edit: `src/internal/conformance/cases.ts`, `README.md`, `docs/roadmap.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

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

## Previous phase handoff

## What was delivered
- `CommandDef.manual` and `Grouping.manual` (optional strings) exist in `src/contracts/command.ts`; `Group` inherits it from `Grouping`.
- `defineGroup` accepts `manual`; `flatten` copies it onto a grouping only when declared.
- `src/internal/usage.ts` writes `help_md` on command and group `cmd` headers.
- `src/internal/runner/manual-entry.test.ts` pins the spec and the unchanged terminal output.
- `src/internal/runner/usage.test.ts` pins the verbatim read-back through the `usage` CLI.

## Key decisions and why
- Property order is `help`, `long_help`, `help_md`, then `subcommand_required` on a group. `help_md` is last on a plain group.
- `longHelpOf(help, summary, tail)` and `helpMdOf(manual, tail)` take strings, because another `Command` parameter adds a lint finding past the baseline.
- `usage generate json` names the field `help_md`, so no test-local KDL reader exists.

## Exact locations (file paths and exported names)
- `src/contracts/command.ts`: `CommandDef.manual`, `Grouping.manual`
- `src/internal/define.ts`: `defineGroup`, `flatten` (file-local)
- `src/internal/usage.ts`: `usageSpec` (exported); `tailOf`, `longHelpOf`, `helpMdOf` (file-local)
- `src/internal/runner/manual-entry.test.ts`: `siteOf`, `build`, `header`, `BuildOptions`, `GroupOptions` (file-local)

## What the next phase needs to know
- The runner does not yet stop on an empty or whitespace-only manual entry. The doc comments in `command.ts` already say it does.
- Test builder: `siteOf({ command?: { manual?, topics? }, group?: { manual?, help? }, exitLabels?, usage? })`.
- The program is `site` and its command is `build`. The group `site` exists only when `group` is given.
- The builder takes options, not commands as the plan described: lint rejects parameters typed `Command` or `Program` (`prefer-readonly-parameter-types`).
- Lint findings must stay within `oxlint-baseline.json`. Regexes need the `u` flag, and test bodies cannot hold conditionals.
- `steme audit` refused to run from the agent shell (it could not find `@steme-dev/standard-library`). phax's gates passed afterwards.
- No file-plan deviations.


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/runner/manual-entry.test.ts

### Planned to edit
- [x] src/contracts/command.ts
- [x] src/internal/define.ts
- [x] src/internal/usage.ts
- [x] src/internal/runner/usage.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-02",
  "title": "An empty manual entry stops the program",
  "model": "claude-haiku-5-5",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-02-empty-manual-stop",
  "plannedFilesToCreate": [],
  "plannedFilesToEdit": [
    "src/internal/runner/run.ts",
    "src/internal/runner/manual-entry.test.ts"
  ],
  "optionalFilesToEdit": [],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(runner): stop a program whose manual entry is empty",
    "body": "A command or a group declaring a manual entry that is empty or only whitespace now stops the program before any command runs, with the program's defect code and the line `error: <full name> declares a manual with no text`, as an empty topic does. The check walks the program's groups and commands in order, after the topics check.\n\nTests cover a command, a nested command and a group, an empty and a whitespace-only text, and a text with surrounding whitespace that still runs."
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
- steme.package.json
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
- If any planned file was not touched or any unplanned (non-optional) file was changed, explain why under "## What the next phase needs to know" in `phase-handoff.md`.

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

At the end, produce two Markdown artifacts inside `.phax-context/`:

1. `.phax-context/summary.md`, a concise record of what happened in the phase;
2. `.phax-context/phase-handoff.md`, the context that should be passed to the next phase.

`summary.md` should use this format:

# Phase summary

## Completed

## Decisions made

## Files changed

## Important constraints preserved

## Known limitations

## Follow-up for next phase

`phase-handoff.md` must contain exactly these four sections in order (phax validates them):

## What was delivered
## Key decisions and why
## Exact locations (file paths and exported names)
## What the next phase needs to know

### What was delivered
One sentence per significant artifact: what exists now that did not before.
Name files and exported symbols. Do not summarise the phase objective — the reader already has `plan.md`.

### Key decisions and why
List only decisions a future reader would find surprising or that constrain the next phase.
Include the reason. Omit decisions the code makes obvious.

### Exact locations (file paths and exported names)
A flat list of every file and symbol the next phase imports, e.g.:
  src/ports/fs.ts  — FileSystem port (ReadFileSystem, WriteFileSystem)

### What the next phase needs to know
Facts not derivable from reading the code: invariants, known gaps, ordering constraints,
deliberate non-implementations, and workarounds that look odd but are intentional.
If the file-plan deviation report above lists any deviations, justify each one here.

Tone: short sentences, bullet lists, 150–400 words total.
No transcript summaries — write decisions and facts only.
Never say 'I implemented X' — state what exists.
Keep it 150–400 words. No session transcript summaries.

The handoff must be concise but sufficient for the next phase to start in a fresh Claude Code session using only:

- the plan preamble;
- its own section of the plan;
- the plan outline;
- `.phax-context/plan.md`, the full plan;
- its phase definition;
- this `phase-handoff.md`.