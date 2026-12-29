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
- phase-03 — Text is cleaned whole ← current phase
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

## phase-03 — Text is cleaned whole {#phase-03-text-is-cleaned-whole}

**Recommended model:** claude-opus-5-6
**Recommended effort:** medium
**Assignment reason:** Every write of a large file moves onto a new layer that nothing in the repository shows yet, and a write left out is a hole that the types should close. It needs a stronger model at the same effort.

Remove the control characters from every text the runner writes, by construction: the runner's functions can only write through a kind of write, and the kind for text cleans.

### Detailed instructions

- In `src/internal/control-characters.ts`, export a function that removes every control character of a string and puts nothing in its place. Newline, tab and every other character stay, in order.
- Create `src/internal/runner/streams.ts`. It turns an `Io` into the host the runner's functions use: the same fields, with `out` and `err` replaced by outputs that expose kinds of write and not the raw `write`. This phase has three kinds. `text` cleans whole and writes. `json` writes what `encodedText` or `messages` produced, as it is. `document` writes a document as it is, and phase 05 makes it depend on the stream. Each output keeps `isTerminal` and `color` readable. Say in the module's comment that a write added later must choose a kind, and that `text` is the one to choose when in doubt.
- In `src/internal/runner/run.ts`, wrap the `Io` once where the run starts, and give the wrapped host to every internal function in place of `Io`. No function below that point has the type `Io`. Turn each write into its kind: help, version, topics, the usage spec, refusals, the refusal hint, the guard's and the preflight's refusals, the notice, defects, `progress`, `say`, and the sentences of errors are `text`; the lines and answers made by `encodedText`, `messages` or `json.ts` are `json`; a document is `document`. Help called with `--help --json` is still text.
- `compose` answers two strings today, and `present` writes them. Make it answer, for each stream, the write to do with its kind, so that `present` cannot mix them. Nothing is written before `compose` has succeeded, stdout is written before the notes, and an empty string writes nothing, all as today. In this phase the result of `render` and of `notes` without `--json` is `text`, so it is cleaned whole. Phase 04 gives it its own kind.
- The newline at the end of a text is decided on the text as it was given, before the cleaning, so the call sites keep their `line(…)`.
- `readDocument` in `src/internal/runner/stdin.ts` takes an `Io` and uses `stdin`, `stdinIsTerminal` and `readFile`. Narrow its parameter to `Pick<Io, "stdin" | "stdinIsTerminal" | "readFile">`.
- In `src/adapters/commander.ts`, add `getOutHasColors: () => true` and `getErrHasColors: () => true` to `configureOutput`. Without them Commander 15 reads the real `process` and its environment, and strips colour sequences from help itself, which would leave `d` where the rule wants `[31md`. Say why in a comment, without naming `process` in code: `src/package.test.ts` allows that word in `process-io.ts` only.
- The usage spec already escapes the C0 controls and DEL, and writes the others raw. The exported function `usageSpec` does not change: the runner cleans what it writes.
- In `src/internal/conformance/cases.ts`, let the cases' call options pass the facts of each stream to the in-memory `Io`, and add the case `text.control-characters`. It checks, without `--json`, an answer through a render, `progress`, `say`, an error's sentence, a refusal of an unknown word and a help, each holding `a\u001b[2Kb\u009bc\u202ed\u007fe`, on streams that take colours and on streams that are not terminals. It also checks `one\r\n\u001b[31mtwo` through `say`, which must give `one`, a newline, `[31mtwo` and a newline. The text `\u001b[31m` must stand only in texts that are not rendered, so that the case stays true after phase 04.
- Follow the rules of the new cases: characters written as escapes, no check of the defect code, no environment variable, stripped flag, `--` or attached dash value, functions within 50 lines, no `Object(x)`, no released case edited. A command with a render must answer something else under `--json` than without it, since `text-mode.test.ts` runs every case again without `--json`.
- In `src/internal/runner/control-character-faults.test.ts`, add two faults: a runner that leaves the characters in text, and one that puts a visible mark in place of each. A wrapper can carry the characters past the cleaning by mapping them to private-use characters in what the program's hooks return, and back, or to the mark, in `write`. Name the exact failed ids of each.
- The property test `cli-arguments.property.test.ts` looks for a call's own word in stdout. If a generated word holds a control character, compare the cleaned word instead of narrowing the generated ones.

### Planned files to create

- `src/internal/runner/streams.ts`
- `src/internal/runner/text-control-characters.test.ts`

### Planned files to edit

- `src/internal/control-characters.ts`
- `src/internal/control-characters.test.ts`
- `src/internal/runner/run.ts`
- `src/internal/runner/stdin.ts`
- `src/adapters/commander.ts`
- `src/internal/conformance/cases.ts`
- `src/internal/runner/control-character-faults.test.ts`

### Optional files that may be edited

- `src/internal/runner/faulty-runners.test.ts`
- `src/internal/runner/cli-arguments.property.test.ts`

### Boundary contracts

`Runner.run(program, io)` does not change. Inside the runner, the wrapped host is the only way to a stream. Phase 04 adds the kind `rendered` to it, and phase 05 changes what the kind `document` does.

### Test strategy

- An answer that holds the characters is written without them, on a stdout that takes colours and on one that is no terminal — small · table · stdout exactly a[2Kbcde and a newline, stderr empty, code 0 · in-phase · ac-answer
- The code units missing from what say writes are exactly the set, over U+0000 to U+FFFF without surrogates — small · table · the ranges of the spec's definition written out in the test · in-phase · ac-whole-set
- No text of the program reaches a stream with a control character, whichever of its places it comes from — small · table · no control character on either stream, and the code of the same call without the characters · in-phase · ac-all-writes
- A help that holds a colour sequence keeps the rest of it, whatever the environment of the tests — small · example · the help with [31m in it · in-phase · ac-all-writes
- Only the control character of a sequence is removed from text, and a carriage return is one — small · example · stdout exactly one, a newline, [31mtwo and a newline · in-phase · ac-residue
- The greet command of 0.1.0's README and a render that reads terminal.color type-check unchanged, and greet is protected — small · example · the type checker, and the greeting with [2K and without U+001B · in-phase · ac-default
- A runner that leaves the characters in text, or marks them, fails the suite — medium · contract · the exact failed ids of each fault, text.control-characters among them · in-phase · ac-suite-catches

### Implementation order

1. Write the removal and its table test.
2. Write `streams.ts`, then move the runner onto it, one write after the other, until `Io` is used only where the run starts.
3. Set Commander's colour answers, with the test of a help.
4. Write the runner's tests over every place a text comes from.
5. Add the conformance case, then the two faults.

### Excluded scope

- Letting any style sequence through, which phase 04 does for `render` and `notes`.
- Cleaning a document, which phase 05 does.
- A change to the exported `usageSpec`.

### Verification

Run `mise exec -- pnpm check:full`. A search of `src/internal/runner/` finds the raw `write` of an output in `streams.ts` only, test files aside.

### Expected handoff content

Describe the wrapped host: its type's name, its kinds, and what `compose` answers now, since phases 04 and 05 build on them. Explain every deviation from the file plan, and any write whose kind was not obvious.

### Commit subject

`feat(runner): remove control characters from every text`

### Commit body

The runner's functions write through kinds of write, and the kind for text
removes the characters a terminal acts on. A write added later has to
choose a kind. Commander no longer strips colours from help by reading
the real process. The case text.control-characters holds every runner to
it.

## Previous phase handoff

## What was delivered

- src/internal/control-characters.ts is new and holds the only definition of the control-character set, exporting escapedControls, which writes every such character left raw by JSON.stringify as \u and four lower-case hexadecimal digits.
- encodedText and every function of messages in src/internal/messages.ts now pass their JSON through escapedControls, with layout, key order and parsed values unchanged.
- src/internal/conformance/cases.ts has the new case json.control-characters in the array controlCharacterCases, spread between exitCodeCases and gainCases.
- src/internal/runner/control-character-faults.test.ts is new, with a faulty runner that leaves the characters raw in JSON and fails json.control-characters alone.
- src/internal/control-characters.test.ts, src/internal/messages.test.ts and src/internal/runner/json-control-characters.test.ts are new tests of the set, the exported JSON functions and the runner's JSON.

## Key decisions and why

- The set is a table of code point ranges, and only escapedControls is exported. — no-control-regex refuses a regular expression holding the characters, and Knip refuses an export no shipped code uses; phase 03 adds the function that removes them.
- The conformance case looks for raw characters in its own literal list and does not use escapedControls to check output. — A broken escape function must not be able to pass the case that tests it.

## Exact locations (file paths and exported names)

- src/internal/control-characters.ts — escapedControls
- src/internal/messages.ts — encodedText, messages
- src/internal/conformance/cases.ts — cases

## What a reader needs to know

- In src/internal/runner/control-character-faults.test.ts, rewriting(rewrite) answers a Runner run function with both streams' writes rewritten, and the faulty table lists [fault, runner, failed ids]; later faults can reuse both.
- Module-local helpers in cases.ts that later cases can reuse: HOSTILE, noRawControl, fromJson, field and controlCharacterCases.
- No existing faulty runner in faulty-runners.test.ts fails the new case.
- The lint baseline rejects lower-case hex in string escapes, strings with escaped backslashes that could be String.raw, four-digit hex numbers without a separator (0x20_2a), and conditionals inside test callbacks.
- In the headless session pnpm lint, pnpm knip and pnpm check:full need an approval it does not have, but the gate's own piped oxlint and knip commands run; steme audit was not run by hand.
- Text and documents are still written raw; phases 03 to 05 take them.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/control-characters.ts
- [x] src/internal/control-characters.test.ts
- [x] src/internal/messages.test.ts
- [x] src/internal/runner/json-control-characters.test.ts
- [x] src/internal/runner/control-character-faults.test.ts

### Planned to edit
- [x] src/internal/messages.ts
- [x] src/internal/conformance/cases.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-03",
  "model": "claude-opus-5-6",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-03-text-is-cleaned-whole",
  "plannedFilesToCreate": [
    "src/internal/runner/streams.ts",
    "src/internal/runner/text-control-characters.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/internal/control-characters.ts",
    "src/internal/control-characters.test.ts",
    "src/internal/runner/run.ts",
    "src/internal/runner/stdin.ts",
    "src/adapters/commander.ts",
    "src/internal/conformance/cases.ts",
    "src/internal/runner/control-character-faults.test.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/runner/faulty-runners.test.ts",
    "src/internal/runner/cli-arguments.property.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(runner): remove control characters from every text",
    "body": "The runner's functions write through kinds of write, and the kind for text\nremoves the characters a terminal acts on. A write added later has to\nchoose a kind. Commander no longer strips colours from help by reading\nthe real process. The case text.control-characters holds every runner to\nit."
  },
  "title": "Text is cleaned whole"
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