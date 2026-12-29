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
- phase-06 — A crash line is cleaned ← current phase
  create: `src/internal/runner/write-defect.ts`, `src/internal/runner/write-defect.test.ts`
  edit: `src/commander.entry.ts`, `src/commander.entry.test.ts`
- phase-07 — The documentation says it
  create: `docs/releases/next.md`
  edit: `README.md`, `examples/greet.ts`, `src/contracts/command.ts`, `docs/briefs/adopt-in-phax.md`, `docs/roadmap.md`, `docs/releases/README.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

## phase-06 — A crash line is cleaned {#phase-06-a-crash-line-is-cleaned}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** medium

Offer `writeDefect` from the runner's entry, so that a program can report an error that escaped the runner without letting its text act on the terminal.

### Detailed instructions

- Create `src/internal/runner/write-defect.ts` with `writeDefect(host, error)`, which answers nothing. `host` is typed `Pick<HostProcess, "stderr">`, with `HostProcess` imported as a type from `src/adapters/process-io.ts`, so that a program hands it Node's `process`. Do not name the parameter `process`: `src/package.test.ts` allows that word in code in `process-io.ts` only.
- It writes one text on `host.stderr`: `defect: `, then the error's message, then a newline, cleaned whole. Reuse `defectText` of `src/internal/runner/outcome.ts` for the line, and the removal of `src/internal/control-characters.ts` for the cleaning. It writes nothing on stdout, sets no exit code and never ends the process.
- The error can be anything that was thrown. An `Error` gives its `message`, or its `name` when the message is empty. Anything else gives its `String(…)`. The function never throws: when `String(…)` throws, as it does for an object without a prototype, it writes a fixed phrase in its place.
- The text is the open question `q-crash-text`, and this section is written on `message`. If the verdict is `defect-text`, use `defectText(Cause.pretty(Cause.die(error)))` instead, which is the text the runner writes for a defect inside a run, and keep the rest.
- Export it from `src/commander.entry.ts`, beside `runner` and `processIo`. The entry holds no code. Add `writeDefect` to the pinned values in `src/commander.entry.test.ts`, which are compared sorted. The type `HostProcess` is exported already.
- Document it above its declaration: what it writes, where, that it is for an error that the runner did not turn into an answer, and that the program sets its own exit code.
- The new test file imports no `node:*` module. A fake `host` with a `write` that records is enough.

### Planned files to create

- `src/internal/runner/write-defect.ts`
- `src/internal/runner/write-defect.test.ts`

### Planned files to edit

- `src/commander.entry.ts`
- `src/commander.entry.test.ts`

### Optional files that may be edited

- (none)

### Boundary contracts

`writeDefect(process, error)` is public, from `@lbdremy/command-contract/commander`. It writes one text on stderr and has no other effect.

### Test strategy

- The line of a crash starts with defect: , ends with a newline, holds the message and no control character, and stdout stays empty — small · example · no[2K database for the message of the spec, on a fake process that records both streams · in-phase · ac-crash
- Any thrown value is written, and the function never throws — small · table · the line written out for a string, undefined, an Error with no message, a tagged error and an object without a prototype · in-phase
- The runner's entry exports writeDefect beside runner and processIo, and nothing else new — small · contract · the pinned list of the entry's values · in-phase

### Implementation order

1. Write the function with its table test.
2. Export it and update the pinned list.

### Excluded scope

- Setting the exit code, or ending the process.
- A conformance case: the function is the package's, and a runner in another language has no such entry.
- The README and the example, which phase 07 writes.

### Verification

Run `mise exec -- pnpm check:full`, then `mise exec -- pnpm build` and `bash scripts/package/verify.sh`, which packs the package and imports each entry from an empty project.

### Expected handoff content

Say which answer to `q-crash-text` was built, and quote the exact line written for the spec's example, since phase 07 shows it. Explain every deviation from the file plan.

### Commit subject

`feat(commander): writeDefect reports a crash without its control characters`

### Commit body

A program hands it the error that reached its main, and it writes the
defect line on stderr, cleaned as the runner cleans its own.

## Previous phase handoff

## What was delivered

- The write kind document of streamOf in src/internal/runner/streams.ts removes every control character when its own output is a terminal, and writes the document as it is otherwise, whatever color and --json say.
- compose in src/internal/runner/run.ts decodes a document given as bytes with ignoreBOM, so a leading byte order mark reaches stdout.
- src/internal/conformance/cases.ts has the new case document.control-characters, and src/internal/runner/control-character-faults.test.ts has two more faulty runners, a redirected document cleaned and a document left on a terminal, each failing document.control-characters alone.
- src/internal/runner/document-control-characters.test.ts is new and tests documents on stdout, in a file, on an Io whose out is its err, and as bytes that are not UTF-8.

## Key decisions and why

- The helpers that take document bytes, hostileDocument and documentByStream in cases.ts and answering in the new test, take a function that returns them. — A Uint8Array parameter is a finding of prefer-readonly-parameter-types past the Oxlint baseline.

## Exact locations (file paths and exported names)

- src/internal/runner/streams.ts — Host, streamOf

## What a reader needs to know

- In the runner, a document is the only write that depends on the isTerminal of an output; processIo still derives color and columns from it.
- The faults of control-character-faults.test.ts and the ids each fails: raw characters in JSON fails json.control-characters; raw characters in text and a mark for each character fail text.control-characters, colours.per-stream and colours.foreign-value; the exact value for render fails output.strip.reduced and colours.foreign-value; a cleaned value for a verdict fails colours.foreign-value; a cursor movement from a render and stderr's colours from stdout fail colours.per-stream; a redirected document cleaned and a document left on a terminal fail document.control-characters.
- Both in-memory Ios, the conformance one and the runner tests' one, decode a written file with a decoder that drops a leading byte order mark; a test of a file's exact bytes replaces writeFile.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/runner/document-control-characters.test.ts

### Planned to edit
- [x] src/internal/runner/streams.ts
- [x] src/internal/runner/run.ts
- [x] src/internal/conformance/cases.ts
- [x] src/internal/runner/control-character-faults.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-06",
  "model": "claude-sonnet-5-6",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-06-a-crash-line-is-cleaned",
  "plannedFilesToCreate": [
    "src/internal/runner/write-defect.ts",
    "src/internal/runner/write-defect.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/commander.entry.ts",
    "src/commander.entry.test.ts"
  ],
  "optionalFilesToEdit": [],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(commander): writeDefect reports a crash without its control characters",
    "body": "A program hands it the error that reached its main, and it writes the\ndefect line on stderr, cleaned as the runner cleans its own."
  },
  "title": "A crash line is cleaned"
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