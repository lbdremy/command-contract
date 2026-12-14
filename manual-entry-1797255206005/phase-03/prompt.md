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
- phase-02 — An empty manual entry stops the program
  create: (none)
  edit: `src/internal/runner/run.ts`, `src/internal/runner/manual-entry.test.ts`
- phase-03 — Conformance cases, README and roadmap ← current phase
  create: `src/internal/conformance/manual-entry.test.ts`
  edit: `src/internal/conformance/cases.ts`, `README.md`, `docs/roadmap.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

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

## Previous phase handoff

## What was delivered
- The empty-manual stop is in `topicsMisdeclared` in `src/internal/runner/run.ts` (file-local). After the topics loop, it returns the first group or command whose `manual` is empty or whitespace-only, as a stderr line, or `undefined`.
- `src/internal/runner/manual-entry-stop.test.ts` holds the stop tests: a command with an empty or whitespace-only entry, a group with a whitespace-only entry, a command nested in a group, `--usage-spec` and `--help` on a broken program, and text with surrounding whitespace that still runs.

## Key decisions and why
- No separate `manualMisdeclared` function. The gate counts `prefer-readonly-parameter-types` per file and rule, and a new function taking a `Program` parameter pushed `run.ts` past its baseline. Folding the check into `topicsMisdeclared` adds no finding.
- Topic errors are reported before manual errors, so an empty topic is still named first.
- Groups are found with `chainOf(command)` over `program.commands`. A group is reported at its first command, before what it holds.
- Test helpers take a `run` callback, not a mutable array parameter, to satisfy the same lint rule.

## Exact locations (file paths and exported names)
- `src/internal/runner/run.ts` — `topicsMisdeclared` (file-local; now also checks manual entries), `misdeclared` (file-local const)
- `src/internal/runner/manual-entry-stop.test.ts` — `recorder`, `recording`, `pairOf` (file-local)
- `src/internal/runner/manual-entry.test.ts` — unchanged from phase-01

## What the next phase needs to know
- The stop message is `error: <full name> declares a manual with no text`, exit code is the program's `defect`. Phase-03 can check the name, not the wording.
- Deviation 1: `run.ts` has no new function. The check is inside `topicsMisdeclared`, for the lint reason above.
- Deviation 2: the stop tests are in `manual-entry-stop.test.ts`, not in `manual-entry.test.ts`. The phase commit `7285387` contains the new file and leaves `manual-entry.test.ts` as it was at phase-01. I did not make this split in my last edits and cannot tell from the repo who did. Phase-03 should add its conformance cases in `src/internal/conformance/manual-entry.test.ts` and not depend on where the stop tests live.
- Lint was refused by the sandbox in this session. The gate's oxlint run is the only lint check, and it passed.
- `pnpm typecheck` and `pnpm test` pass (741 tests).


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to edit
- [x] src/internal/runner/run.ts
- [ ] src/internal/runner/manual-entry.test.ts

### Unplanned files created
> Deviation — agent must explain in `phase-handoff.md` under "What the next phase needs to know".
- src/internal/runner/manual-entry-stop.test.ts

**Summary:** Deviations detected — see sections above.

## Current phase

{
  "id": "phase-03",
  "title": "Conformance cases, README and roadmap",
  "model": "claude-sonnet-5-5",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-03-conformance-and-docs",
  "plannedFilesToCreate": [
    "src/internal/conformance/manual-entry.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/internal/conformance/cases.ts",
    "README.md",
    "docs/roadmap.md"
  ],
  "optionalFilesToEdit": [],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(conformance): hold a runner to the manual entry's help_md",
    "body": "Two new conformance cases hold a runner in another language to the same help_md: usage.manual-entry checks a command's and a group's header lines byte for byte, the exit codes and topics after the manual entry, and no help_md where none is declared; usage.manual-entry-empty checks that an empty manual entry on a command or a group stops the program with the defect code before anything runs. No released case is edited.\n\nThe README says what each of a command's texts is for and how the reference is generated from the spec, and the roadmap ticks manual-entry."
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