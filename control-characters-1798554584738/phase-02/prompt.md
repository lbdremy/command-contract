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

- phase-01 — Each output stream says what it is
  create: (none)
  edit: `src/contracts/command.ts`, `src/index.ts`, `src/index.test.ts`, `src/adapters/process-io.ts`, `src/adapters/process-io.test.ts`, `src/adapters/commander.ts`, `src/internal/runner/run.ts`, `src/internal/conformance/memory-io.ts`, `src/internal/conformance/text-mode.test.ts`, `src/internal/runner/testing/memory-io.ts`
- phase-02 — JSON escapes the control characters ← current phase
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

## phase-02 — JSON escapes the control characters {#phase-02-json-escapes-the-control-characters}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** medium

Write every control character of the runner's JSON, and of the exported JSON functions, in its escaped form, so that a terminal shows harmless text and a parser reads the same value.

### Detailed instructions

- Create `src/internal/control-characters.ts`. It holds the one definition of the set: U+0000 to U+001F except U+0009 and U+000A, U+007F to U+009F, U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069. Recognise a character by its code point in a scan. Do not write a regular expression that holds control characters: the lint rule `no-control-regex` refuses it, and no baseline entry may be added.
- Export from it only what this phase uses, a function that takes the output of `JSON.stringify` and answers it with every raw control character as `\u` and four lower-case hexadecimal digits. Knip refuses an export that no shipped code uses, so the function that removes the characters comes in phase 03.
- In `src/internal/messages.ts`, pass the result of `JSON.stringify` through it in `encodedText` and in `compact`. A raw control character can only stand inside a JSON string there. The layout, the order of the keys, the `$schema` key first and the last newline do not change. Say in the comments of both that the characters are escaped.
- This covers the answer with and without `--json`, the record of `--out`, the contracts of `--json-schema` and the five message lines, because all of them are written by these two functions. Check it by searching `src/internal/runner/` for any other `JSON.stringify` whose result is written on a stream. The one in `outcome.ts` lays out an error's fields as text, and stays.
- In `src/internal/conformance/cases.ts`, add an array of new cases for this spec, such as `controlCharacterCases`, and spread it in the final table after `...exitCodeCases` and before `...gainCases`. Add the case `json.control-characters`. With the text `a\u001b[2Kb\u009bc\u202ed\u007fe` it checks that an answer with a render under `--json`, and an answer without a render with and without `--json`, hold the escaped text, hold no raw control character and parse to the original. It checks the same on a `note`, an `error`, a `refused` and a `written` line, on the record of `--out` with a path that holds U+009B, and on the contracts of a command whose schema has a `description` that holds U+009B and U+007F.
- Rules for a new case: write the characters as escapes in the source, never raw. Do not check the program's defect code. Do not use environment variables, stripped flags, `--` or attached dash values, which existing faulty runners break. Do not make a call depend on the result of another. Keep each function within 50 lines, and use no `Object(x)`, because the lint baseline counts them.
- Create `src/internal/runner/control-character-faults.test.ts`. Its first fault is a runner that leaves the characters raw in JSON: a wrapper around the package's runner that turns the escapes of U+007F and above back into raw characters in what it writes. The test names the exact ids that `conformance` reports as failed for it. Write a faulty runner as `const x: Runner["run"] = (program, io) => …`, so that its parameter types are inferred.
- New test files import neither `node:*` nor `fast-check`, which the baseline of `steme audit` accepts file by file. Use tables over every code unit instead.
- Add no `summary` key to the contracts of a command (`src/internal/catalogue.ts`): the released case `catalogue.command` pins the entry. Prove the rule on the `description` of a schema, as the spec's criterion says, with the characters in the command's summary too.

### Planned files to create

- `src/internal/control-characters.ts`
- `src/internal/control-characters.test.ts`
- `src/internal/messages.test.ts`
- `src/internal/runner/json-control-characters.test.ts`
- `src/internal/runner/control-character-faults.test.ts`

### Planned files to edit

- `src/internal/messages.ts`
- `src/internal/conformance/cases.ts`

### Optional files that may be edited

- `src/internal/runner/faulty-runners.test.ts`

### Boundary contracts

`encodedText` and `messages` are public. Their signatures do not change, and their results parse to the same values as before. Only the bytes of strings that hold U+007F or a later control character change.

### Test strategy

- The escaped code units are exactly the set, each in its own form, over U+0000 to U+FFFF — small · table · the ranges of the spec's definition written out in the test, and JSON.parse giving back each character · in-phase
- A JSON answer holds each character escaped, none raw, and parses to the original — small · table · the literal escaped text, and the original value · in-phase · ac-json-answer
- The record of --out and the contracts of --json-schema hold no raw control character and keep their values — small · example · the path as given and the schema description as declared · in-phase · ac-json-others
- Each of the five message lines holds no raw control character and parses to the original characters — small · table · the texts handed to the command, its error, its refusal and its defect · in-phase · ac-json-lines
- encodedText and every function of messages escape the characters and keep the strings — small · table · the original strings, read back with JSON.parse · in-phase · ac-json-exports
- JSON without these characters keeps its bytes, accents and emoji included — small · example · the literal output of 0.1.0, written out in the test · in-phase · ac-json-unchanged
- The package's runner passes json.control-characters and every released case — medium · contract · a conformance report with no failed case · in-phase · ac-suite-passes
- A runner that leaves the characters raw in JSON fails the suite — medium · contract · the exact failed ids, json.control-characters among them · in-phase · ac-suite-catches

### Implementation order

1. Write the set and the escape, with the table test over every code unit.
2. Use it in `encodedText` and `compact`, with their tests.
3. Write the runner's tests for the answer, the record, the contracts and the lines.
4. Add the conformance case, then the faulty runner that fails it.

### Excluded scope

- Text and documents, which phases 03 to 05 take.
- The style sequences of a note, which phase 04 removes.
- A `summary` key in the contracts.

### Verification

Run `mise exec -- pnpm test src/internal/messages.test.ts src/internal/control-characters.test.ts src/internal/runner src/internal/conformance`, then `mise exec -- pnpm check:full`. No baseline file changes except by shrinking.

### Expected handoff content

Name the exported function, the array that holds the new cases, and the helpers of the fault test file that later phases can reuse. Explain every deviation from the file plan, and say whether an existing faulty runner fails the new case too.

### Commit subject

`feat(json): escape every control character in the runner's JSON`

### Commit body

encodedText and messages write DEL, the C1 controls and the bidirectional
controls as \u escapes, as JSON already does for the C0 controls. A parser
reads the same value. The case json.control-characters holds every runner
to it.

## Previous phase handoff

## What was delivered

- src/contracts/command.ts exports a new interface Output { write, isTerminal, color }, also exported from src/index.ts, and Io now has columns, out: Output and err: Output in place of terminal and the out and err functions.
- processIo in src/adapters/process-io.ts builds out and err each from its own stream, and takes columns from stdout, 80 when stdout is not a terminal or has no number.
- src/internal/runner/run.ts writes through io.out.write and io.err.write, and tells render of stdout's color and notes of stderr's color.
- Both in-memory Io helpers accept isTerminal and color facts for each stream.

## Key decisions and why

- The per-stream options are named out and err in src/internal/conformance/memory-io.ts, and outStream and errStream in src/internal/runner/testing/memory-io.ts. — The runner helper already uses out and err for the recorded writes of its MemoryIo and Call results, and released conformance cases still pass terminal to the suite helper.
- parseCall's TerminalSpec in src/adapters/commander.ts holds columns only. — The adapter reads nothing else; whether a stream takes colours is not passed to Commander.

## Exact locations (file paths and exported names)

- src/contracts/command.ts — Io, Output, Terminal
- src/adapters/process-io.ts — processIo, HostProcess
- src/internal/conformance/memory-io.ts — memoryIo, MemoryIoOptions
- src/internal/runner/testing/memory-io.ts — memoryIo, call, MemoryIoOptions

## What a reader needs to know

- In both helpers, a stream given no facts takes color (terminal.color or color, false by default) as both isTerminal and color, so a terminal without colours has to be given through out/err or outStream/errStream.
- Nothing in the runner reads isTerminal yet, and what the runner writes is unchanged; the comments on Document, Terminal, render, notes and document are left for phase-07.
- Lint ratchet traps met here: a new test.each inside an existing describe can trip max-lines-per-function, a mutable array parameter trips prefer-readonly-parameter-types, and a concise arrow returning push() as a void callback trips strict-void-return.
- mise exec -- pnpm and running a python script needed an approval the headless session did not have; plain pnpm scripts ran.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to edit
- [x] src/contracts/command.ts
- [x] src/index.ts
- [x] src/index.test.ts
- [x] src/adapters/process-io.ts
- [x] src/adapters/process-io.test.ts
- [x] src/adapters/commander.ts
- [x] src/internal/runner/run.ts
- [x] src/internal/conformance/memory-io.ts
- [x] src/internal/conformance/text-mode.test.ts
- [x] src/internal/runner/testing/memory-io.ts

### Optional files touched
- src/internal/runner/outcomes.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-02",
  "model": "claude-sonnet-5-6",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-02-json-escapes-the-control-characters",
  "plannedFilesToCreate": [
    "src/internal/control-characters.ts",
    "src/internal/control-characters.test.ts",
    "src/internal/messages.test.ts",
    "src/internal/runner/json-control-characters.test.ts",
    "src/internal/runner/control-character-faults.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/internal/messages.ts",
    "src/internal/conformance/cases.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/runner/faulty-runners.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(json): escape every control character in the runner's JSON",
    "body": "encodedText and messages write DEL, the C1 controls and the bidirectional\ncontrols as \\u escapes, as JSON already does for the C0 controls. A parser\nreads the same value. The case json.control-characters holds every runner\nto it."
  },
  "title": "JSON escapes the control characters"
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