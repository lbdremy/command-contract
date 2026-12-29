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

# Control characters

The runner stops writing characters that drive a terminal. Text is cleaned whole, the runner's JSON escapes the characters, a document is cleaned only on a terminal, and `render` and `notes` may write colours around values that were cleaned first.

The plan runs in seven phases. Phase 01 changes the shape of `Io`, so that each output stream carries what is known of it. Phase 02 escapes the JSON. Phase 03 makes every write of the runner choose a kind, and cleans text by construction. Phase 04 lets colours through in rendered text and splits the exact answer from the cleaned one. Phase 05 decides on documents by stream. Phase 06 adds `writeDefect`. Phase 07 writes the documentation.

Terms used in every phase:

- **Control character**: U+0000 to U+001F except U+0009 and U+000A, U+007F to U+009F, U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069.
- **Cleaned**: control characters removed, with nothing in their place. `\u001b[31m` leaves `[31m`.
- **Style sequence**: U+001B, `[`, any number of digits, semicolons and colons, then `m`.
- **Escaped form**: the C0 controls as `JSON.stringify` writes them today, any other control character as `\u` and four lower-case hexadecimal digits.
- **Takes colours**: a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set.

Three places where a criterion or the spec's sample meets something else in the code were found while planning, and the arbitrations below settle how each is handled: Commander strips colours itself, a leading byte order mark is dropped today, and the crash line of the sample shows less than the runner's own defect text.

## Gate profile

`standard`

## Required commands

- (none)

None. Every phase works with the commands the repository already has, and no phase needs a new one granted.

## Technical arbitrations

- **`Io` carries one `Output` for each stream.** `Io` has `columns`, `out` and `err`, and each output has `write`, `isTerminal` and `color`. The facts travel with the stream, so `{ ...io, out: io.err }` is right with nothing more to say. Loss accepted: every `Io` built by hand stops type-checking, and the release notes say so.
- **`Terminal` keeps its two fields, in the order `columns`, `color`.** The released case `output.strip.reduced` compares what `render` receives with `JSON.stringify`, so the runner builds `{ columns, color }` in that order and adds no key. Loss accepted: a hook is not told whether its stream is a terminal, only whether it takes colours.
- **The conformance suite's in-memory `Io` keeps its `terminal` option.** The released cases `program.root-help` and `output.strip.reduced` pass it, and no released case is edited. New options for each stream stand beside it. Loss accepted: two ways to say the same thing in a test helper.
- **The runner's own functions never see the raw `write`.** From phase 03, a module `src/internal/runner/streams.ts` wraps the `Io` once, at the top of the run, and exposes kinds of write (`text`, `json`, `document`, then `rendered`). A write added later must choose a kind, and the default kind cleans whole. Loss accepted: one more layer between the runner and its `Io`.
- **Characters are recognised by code point in one pass, never by a regular expression that holds them.** The lint rule `no-control-regex` is on and no baseline entry may be added. A single pass also settles nested sequences: in `\u001b\u001b[31m[32m` only `\u001b[31m` is a style sequence, and removing it does not make `[32m` one. Loss accepted: a few more lines than a regular expression.
- **JSON is escaped after `JSON.stringify`, over the whole string.** A control character can only stand inside a JSON string there, because the layout holds spaces and newlines alone. Loss accepted: a second pass over each answer.
- **A note's style sequences are removed before the text is split into lines, in the runner and not in `messages.note`.** `messages.note` is a public function that must return the original strings when parsed. Under `--json` the other control characters of a note stay, escaped. Loss accepted: a program that calls `messages.note` itself with a coloured text gets the colour, escaped.
- **The newline at the end of a text is decided on the text as the hook returned it, before the cleaning.** An empty render still writes nothing. Loss accepted: a text that ends with a newline then a control character gets one blank line more than it could.
- **An uncleanable answer changes the write, not what the hook is told.** `terminal.color` still says whether the stream takes colours, as §5.10 of the spec asks, and the runner drops the colours when it writes. Loss accepted: such a hook may compute colours that nobody sees.
- **When the cleaning changes nothing, `render` and `notes` receive the very value the verdicts receive.** The contract is then decoded once, as today. Loss accepted: none in what a program sees, since the two decodes are equal.
- **Commander is told that both streams take colours.** Commander 15 strips colour sequences from help when it believes the stream has none, and it decides so by reading the real `process` and its environment. A help holding `\u001b[31md` would then show `d` instead of `[31md`, and the answer would depend on the real process instead of the `Io`. The adapter sets `getOutHasColors` and `getErrHasColors` to answer true, and the runner's own cleaning does the rest. Loss accepted: Commander still ignores the sequences when it measures a line, so a help that holds one may wrap a few columns late.
- **The contracts gain no summary.** The catalogue of `src/internal/catalogue.ts` has none, and the released case `catalogue.command` pins its keys. The rule on the contracts (ac-json-others) is proved on a schema's `description` that holds U+009B and U+007F, which the contracts carry, while the command's summary holds them too and must leave nothing raw. Loss accepted: a reader of the contracts still does not find a command's summary there.
- **A document given as bytes keeps its byte order mark on stdout.** The decoder drops a leading one today, and §5.16 asks for the exact bytes when stdout is not a terminal. The decoder is told to keep it. Bytes that are not UTF-8 stay a defect on stdout. Loss accepted: a terminal is also sent the mark, which is not in the set of control characters.
- **New conformance cases never check the program's defect code.** The released fault `1 for a defect` lists every case that does, so a new one would change that list. The defect line's text is checked in the package's own tests, and in a case only without its code. Loss accepted: none for a runner, since released cases already hold the code.
- **New cases stay in `src/internal/conformance/cases.ts`, in an array spread between `exitCodeCases` and `gainCases`.** Their helpers are local to that file, and `case-ids.test.ts` wants `gainCases` to end the table. Loss accepted: the file grows.
- **The faulty runners of this spec have their own test file.** `src/internal/runner/control-character-faults.test.ts` is created in phase 02 and grows with each rule. Each fault is a wrapper around the package's runner that breaks one rule, and the test names the exact ids that fail. Loss accepted: two files hold faulty runners.
- **The notes of the next version go in `docs/releases/next.md`.** The version is the maintainer's, so the file has no number, and the maintainer renames it at the release. Loss accepted: one file in that folder is not named after a version until then.

## Arbitrated questions

### q-crash-text — What does `writeDefect` write after `defect: `: the error's message alone, or the runner's own defect text with the error's name and its stack?

- message — The message alone, as the spec's sample shows: `defect: no[2K database`. — abandons: The place where the error was thrown: a person who reports a crash has no stack to give, unless the program writes it itself.
- defect-text — The text the runner writes for a defect inside a run, which is Effect's rendering of the error with its name and its stack. — abandons: The line of the spec's sample, and a short message for the person: the crash fills the terminal with frames of the program's code.

Recommendation: message — The spec's sample shows the message alone, and says that phax's line must not change. phax's `writeDefect` at commit 6f20509 is the model, but it is in another repository that this session could not read, so whoever answers can check it there. The acceptance criterion holds for both options. Phase 06 is written on `message`.

Decision: message — by operator (Rémy Loubradou), 2026-12-29
Why: phax's writeDefect at commit 6f20509 and holdline's main both write the message alone, checked on 2026-12-29, so nothing changes for the people who use them. Advocate: The strongest case for defect-text: a crash that escaped the runner is a bug, and its name and stack say where it was thrown, so a person can report it without the program writing anything more, and it reads like every other defect the runner writes. Principles: C1, C5. Reversibility: cheap. Revised: none. Phase: phase-06.

## Decision log

- 2026-12-29 q-crash-text decided message — operator (Rémy Loubradou)

## Plan outline

- phase-01 — Each output stream says what it is ← current phase
  create: (none)
  edit: `src/contracts/command.ts`, `src/index.ts`, `src/index.test.ts`, `src/adapters/process-io.ts`, `src/adapters/process-io.test.ts`, `src/adapters/commander.ts`, `src/internal/runner/run.ts`, `src/internal/conformance/memory-io.ts`, `src/internal/conformance/text-mode.test.ts`, `src/internal/runner/testing/memory-io.ts`
- phase-02 — JSON escapes the control characters
  create: `src/internal/control-characters.ts`, `src/internal/control-characters.test.ts`, `src/internal/messages.test.ts`, `src/internal/runner/json-control-characters.test.ts`, `src/internal/runner/control-character-faults.test.ts`
  edit: `src/internal/messages.ts`, `src/internal/conformance/cases.ts`
- phase-03 — Text is cleaned whole
  create: `src/internal/runner/streams.ts`, `src/internal/runner/text-control-characters.test.ts`
  edit: `src/internal/control-characters.ts`, `src/internal/control-characters.test.ts`, `src/internal/runner/run.ts`, `src/internal/runner/stdin.ts`, `src/adapters/commander.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/control-character-faults.test.ts`
- phase-04 — Render and notes may write colours
  create: `src/internal/runner/cleaned-answer.ts`, `src/internal/runner/cleaned-answer.test.ts`, `src/internal/runner/colours.test.ts`
  edit: `src/internal/control-characters.ts`, `src/internal/control-characters.test.ts`, `src/internal/runner/streams.ts`, `src/internal/runner/run.ts`, `src/internal/runner/json.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/control-character-faults.test.ts`
- phase-05 — A document is cleaned on a terminal only
  create: `src/internal/runner/document-control-characters.test.ts`
  edit: `src/internal/runner/streams.ts`, `src/internal/runner/run.ts`, `src/internal/conformance/cases.ts`, `src/internal/runner/control-character-faults.test.ts`
- phase-06 — A crash line is cleaned
  create: `src/internal/runner/write-defect.ts`, `src/internal/runner/write-defect.test.ts`
  edit: `src/commander.entry.ts`, `src/commander.entry.test.ts`
- phase-07 — The documentation says it
  create: `docs/releases/next.md`
  edit: `README.md`, `examples/greet.ts`, `src/contracts/command.ts`, `docs/briefs/adopt-in-phax.md`, `docs/roadmap.md`, `docs/releases/README.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

## phase-01 — Each output stream says what it is {#phase-01-each-output-stream-says-what-it-is}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** medium

Give `Io` one output for each stream, each saying whether it is a terminal and whether it takes colours, and tell `render` of stdout and `notes` of stderr. What the runner writes does not change in this phase.

### Detailed instructions

- In `src/contracts/command.ts`, add and document `interface Output { readonly write: (text: string) => Effect.Effect<void>; readonly isTerminal: boolean; readonly color: boolean }`. In `Io`, replace `terminal`, `out` and `err` with `readonly columns: number`, `readonly out: Output` and `readonly err: Output`. `Terminal` stays `{ columns, color }`. The documentation comment of `Io` stands above `ErrorText` today: put it back above `Io`, and write it for the new shape.
- Export the type `Output` from `src/index.ts`, and add it to the pinned list of gained types in `src/index.test.ts`.
- In `src/adapters/process-io.ts`, rename the local interface `Output` (the stream of a process) to a name that does not clash, such as `HostStream`. `processIo` answers `columns` from stdout, 80 when stdout is not a terminal or has no number, and builds `out` and `err` each from its own stream: `isTerminal` is that stream's `isTTY === true`, and `color` is `isTerminal` while `env.NO_COLOR` is undefined. An empty NO_COLOR counts as set. Update the comments that say the terminal is read of stdout alone.
- In `src/internal/runner/run.ts`, replace every `io.out(text)` and `io.err(text)` with `io.out.write(text)` and `io.err.write(text)`. The calls are in `defectOut`, `refusedOut`, `present`, `execute` (`progress`, `say`, the texts of a failure), `printContracts`, `envRefusedOut`, `guardThen`, the usage spec and usage flag, the topics, the displayed help and version, the preflight refusal and the notice. Search the file until none is left.
- In `compose` of the same file, hand `render` the object `{ columns: io.columns, color: io.out.color }` and `notes` the object `{ columns: io.columns, color: io.err.color }`. Keep the two keys in that order and add none: the released case `output.strip.reduced` compares them with `JSON.stringify`. Type the hooks with `Terminal` in place of `Io["terminal"]`.
- In `src/adapters/commander.ts`, `parseCall` uses only the columns of the terminal it is handed. Narrow its parameter type to what it uses, and pass the columns from `run.ts`.
- In `src/internal/conformance/memory-io.ts`, keep the option `terminal?: Terminal`, which released cases pass, and add optional facts for each stream, such as `out?` and `err?` of `{ isTerminal, color }`. With `terminal` alone, both streams take its `color`, and `isTerminal` equals that `color`. With nothing given, there are 80 columns and neither stream is a terminal. The results `out()`, `err()` and `writes()` of the helper do not change.
- In `src/internal/runner/testing/memory-io.ts`, keep `columns?` and `color?`, with `color` setting both streams the same way, and add the same optional facts for each stream.
- In `src/internal/conformance/text-mode.test.ts`, the wrapper replaces `io.out` and `io.err` by functions. Make it replace the `write` of each: `out: { ...io.out, write: … }`.
- In `src/adapters/process-io.test.ts`, give the fake process an `isTTY` for stderr, and rewrite the assertions on `io.terminal`, `io.out("a")` and `io.err("b")` for the new shape. The file may import only the Node modules it imports today.
- These users build no `Io` of their own and should need no change: `argv-inputs.test.ts`, `cli-arguments.property.test.ts`, `json.test.ts` (it spreads the helper's `io`), `faulty-runners.test.ts`, `never-exits.test.ts` and `stdin-flag.test.ts`. Let the type checker confirm it.
- Edit no released conformance case, and write no disable comment, type assertion or baseline entry.

### Planned files to create

- (none)

### Planned files to edit

- `src/contracts/command.ts`
- `src/index.ts`
- `src/index.test.ts`
- `src/adapters/process-io.ts`
- `src/adapters/process-io.test.ts`
- `src/adapters/commander.ts`
- `src/internal/runner/run.ts`
- `src/internal/conformance/memory-io.ts`
- `src/internal/conformance/text-mode.test.ts`
- `src/internal/runner/testing/memory-io.ts`

### Optional files that may be edited

- `src/internal/runner/outcomes.test.ts`
- `src/internal/runner/json.test.ts`

### Boundary contracts

`Io` is a public type. After this phase it is `{ argv, stdin, stdinIsTerminal, readFile, writeFile, env, columns, out, err }`, where `out` and `err` are `Output { write, isTerminal, color }`. Phases 03 to 05 read `isTerminal` and `color` from the output they write to, and from nowhere else.

### Test strategy

- processIo says of stdout and stderr, each on its own, whether it is a terminal and takes colours — small · table · the facts expected for stdout alone a terminal, stderr alone a terminal, and both with NO_COLOR set to the empty string · in-phase · ac-process-streams
- processIo writes on the stream it was asked to write on, and reads the columns of stdout — small · example · the texts a fake process received on each stream, and 80 columns without a terminal · in-phase
- render is told of stdout and notes of stderr — small · table · the terminal each hook recorded for streams that differ · in-phase · ac-per-stream

### Implementation order

1. Change the contract's types and the entry's exports.
2. Change `processIo` and its tests.
3. Change the runner and the Commander adapter.
4. Change the two in-memory helpers and the text-mode wrapper.
5. Add the test that the hooks are told of their own stream, beside the ones of `terminal` in `outcomes.test.ts`.

### Excluded scope

- Any change to what the runner writes.
- The comments on `Document`, `Terminal`, `render`, `notes` and `document`, which phase 07 rewrites once every rule holds.
- New conformance cases.

### Verification

Run `mise exec -- pnpm typecheck`, then `mise exec -- pnpm test`. Every released conformance case passes unedited. A search of `src/` finds no `io.terminal`, and no call of `io.out(` or `io.err(` on an `Io`.

### Expected handoff content

Say what the options of the two in-memory helpers are called, since phases 03 to 05 use them. Explain every file edited outside the plan, and every planned file left alone.

### Commit subject

`feat(contract)!: each output stream of an Io says what it is`

### Commit body

An Io has one output for each stream, with its write, whether it is a
terminal and whether it takes colours. render is told of stdout, and
notes of stderr. processIo reads each stream on its own.

## Previous phase handoff

(no previous phase)

## Current phase

{
  "id": "phase-01",
  "model": "claude-sonnet-5-6",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-01-each-output-stream-says-what-it-is",
  "plannedFilesToCreate": [],
  "plannedFilesToEdit": [
    "src/contracts/command.ts",
    "src/index.ts",
    "src/index.test.ts",
    "src/adapters/process-io.ts",
    "src/adapters/process-io.test.ts",
    "src/adapters/commander.ts",
    "src/internal/runner/run.ts",
    "src/internal/conformance/memory-io.ts",
    "src/internal/conformance/text-mode.test.ts",
    "src/internal/runner/testing/memory-io.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/runner/outcomes.test.ts",
    "src/internal/runner/json.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(contract)!: each output stream of an Io says what it is",
    "body": "An Io has one output for each stream, with its write, whether it is a\nterminal and whether it takes colours. render is told of stdout, and\nnotes of stderr. processIo reads each stream on its own."
  },
  "title": "Each output stream says what it is"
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
- Edit files with your file tools, never with an in-place stream editor such as `sed -i`: on macOS, `sed -i -E` writes a `<file>-E` backup beside each file it edits.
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