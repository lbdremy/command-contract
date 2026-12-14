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

- phase-01 — The manual entry in the contract and the usage spec ← current phase
  create: `src/internal/runner/manual-entry.test.ts`
  edit: `src/contracts/command.ts`, `src/internal/define.ts`, `src/internal/usage.ts`, `src/internal/runner/usage.test.ts`
- phase-02 — An empty manual entry stops the program
  create: (none)
  edit: `src/internal/runner/run.ts`, `src/internal/runner/manual-entry.test.ts`
- phase-03 — Conformance cases, README and roadmap
  create: `src/internal/conformance/manual-entry.test.ts`
  edit: `src/internal/conformance/cases.ts`, `README.md`, `docs/roadmap.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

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

## Previous phase handoff

(no previous phase)

## Current phase

{
  "id": "phase-01",
  "model": "claude-sonnet-5-5",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-01-manual-in-the-spec",
  "plannedFilesToCreate": [
    "src/internal/runner/manual-entry.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/contracts/command.ts",
    "src/internal/define.ts",
    "src/internal/usage.ts",
    "src/internal/runner/usage.test.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/define.test.ts",
    "src/internal/runner/testing/memory-io.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(usage): write a command's and a group's manual entry as help_md",
    "body": "A command and a group declare `manual`, a Markdown text written by hand for the reference. The usage spec writes it as the cmd node's help_md, after long_help: on a command, followed by the same tail long_help carries (the Exit codes list, then the topics); on a group, before subcommand_required. A node without a manual entry is written exactly as before, and nothing the terminal prints reads the field.\n\nTests pin the header lines, the tail, the absence of help_md, the unchanged terminal output, and the text read back unchanged by the usage CLI."
  },
  "title": "The manual entry in the contract and the usage spec"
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