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
- phase-05 — A document is cleaned on a terminal only ← current phase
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

## phase-05 — A document is cleaned on a terminal only {#phase-05-a-document-is-cleaned-on-a-terminal-only}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** medium

Clean a document that is written on a terminal, and write its exact bytes everywhere else, with or without `--json`.

### Detailed instructions

- In `src/internal/runner/streams.ts`, make the kind `document` read `isTerminal` of the very output it writes to. On a terminal it removes every control character, style sequences reduced to their residue as in any text. Elsewhere it writes the document as it is. `--json` changes nothing, and no newline is added. `color` plays no part: a terminal with NO_COLOR set is still a terminal.
- In `compose` of `src/internal/runner/run.ts`, a document given as bytes is decoded before it is written on stdout, and the decoder drops a leading byte order mark. Create it with `ignoreBOM: true` beside `fatal: true`, so that the mark is kept. Bytes that are not UTF-8 stay a defect on stdout, on a terminal or not.
- A document written with `--out <path>` keeps the path it has today: the file receives the bytes as the command gave them, and the record's digest is computed on those bytes. The record itself is the runner's JSON and is escaped. `--out -` is stdout and follows the rule of stdout.
- In `src/internal/conformance/cases.ts`, add the case `document.control-characters`. A command answers a document that holds `a\u009bb\r\n`, once as a string and once as UTF-8 bytes. With stdout a terminal, the four calls (no `--out` and `--out -`, each with and without `--json`) hold `ab` and a newline in its place. With stdout no terminal, the same four calls give the document exactly. With `--out doc.txt`, the file is exact in both. Use the suite's own UTF-8 helpers of `src/internal/conformance/utf8.ts`, and import nothing of Node.
- Follow the rules of the new cases: characters written as escapes, no check of the defect code, no environment variable, stripped flag, `--` or attached dash value, functions within 50 lines, no `Object(x)`, no released case edited.
- In `src/internal/runner/control-character-faults.test.ts`, add two faults, `{ ...io, out: { ...io.out, isTerminal: true } }`, which cleans a redirected document, and the same with `isTerminal: false`, which leaves one as it is on a terminal. Name the exact failed ids. The table then holds every fault of the spec: left in text, left raw in JSON, replaced by a mark, an exact value to `render`, a cleaned one to a verdict, a cursor movement let through, stderr decided from stdout, and the two of documents.
- Test an `Io` whose `out` is its `err`, copied from one whose stdout is no terminal and whose stderr takes colours. The program's `--help`, a command with a coloured render and a command that answers a document holding U+009B are all written on stderr, the rendered text with its colours and the document cleaned. stdout stays empty.

### Planned files to create

- `src/internal/runner/document-control-characters.test.ts`

### Planned files to edit

- `src/internal/runner/streams.ts`
- `src/internal/runner/run.ts`
- `src/internal/conformance/cases.ts`
- `src/internal/runner/control-character-faults.test.ts`

### Optional files that may be edited

- `src/internal/runner/faulty-runners.test.ts`

### Boundary contracts

The hook `document` does not change. What its bytes become depends on `isTerminal` of the output they are written to, and never on `--json`.

### Test strategy

- A document on a terminal is cleaned in the four calls, given as a string or as bytes, with no newline added — small · table · the document with ab and a newline in place of the text that holds the characters · in-phase · ac-document-screen
- A document on a stdout that is no terminal is exact in the four calls — small · table · the document as the command gave it, a leading byte order mark included · in-phase · ac-document-exact
- A document in a file is exact, and its record states the digest of those bytes — small · table · the bytes the command gave, and the digest computed on them · in-phase · ac-document-file
- An Io whose out is its err is decided from what is known of stderr — small · example · the help, the coloured text and the cleaned document on stderr, and an empty stdout · in-phase · ac-out-is-err
- Bytes that are not UTF-8 stay a defect on stdout — small · table · the defect code on a terminal and off one · in-phase
- The package's runner passes every case, the five new ones included — medium · contract · a conformance report with no failed case that names the five new ids · in-phase · ac-suite-passes
- A runner that cleans a redirected document, or leaves one as it is on a terminal, fails the suite — medium · contract · the exact failed ids of each fault, document.control-characters among them · in-phase · ac-suite-catches

### Implementation order

1. Make the kind `document` depend on its stream, and keep the byte order mark.
2. Write the runner's tests for the four calls, the file and the shared stream.
3. Add the conformance case, then the two faults.
4. Read the table of faults against the spec's list, and see that none is missing.

### Excluded scope

- Cleaning a file written with `--out <path>`.
- What another program shows of a piped document.
- Escaping a document that is JSON: the runner does not know its format.

### Verification

Run `mise exec -- pnpm check:full`. The conformance report of the package's runner names `text.control-characters`, `json.control-characters`, `document.control-characters`, `colours.per-stream` and `colours.foreign-value`, and has no failed case.

### Expected handoff content

List the faults with the ids each one fails. Say whether anything besides a document depends on `isTerminal`. Explain every deviation from the file plan.

### Commit subject

`feat(runner): clean a document on a terminal, and only there`

### Commit body

A document written on a terminal has no control character, with or without
--json. Redirected, piped or written with --out, it keeps its exact bytes,
a leading byte order mark included. The case document.control-characters
holds every runner to it.

## Previous phase handoff

## What was delivered

- src/internal/runner/cleaned-answer.ts is new and exports cleanedForm: from an encoded form it answers the form without control characters, at any depth and in keys, with changed, or Uncleanable.
- src/internal/control-characters.ts also exports withStylesAlone (style sequences kept, other control characters removed), withoutStylesOrControls (both removed) and withoutStyles (style sequences removed, other control characters left for JSON to escape).
- streamOf in src/internal/runner/streams.ts has the kind rendered(text, coloured), the only write that can let a style sequence through: it does so when coloured is true and the color of its own output is true.
- compose in src/internal/runner/run.ts hands verdicts and handsOver the exact value, and render and notes the shown one, which the local function shownAnswer makes.
- noteLines in src/internal/runner/json.ts removes style sequences before it splits the text into lines, for notes, progress, say and the notice; the exported messages.note is unchanged.
- src/internal/conformance/cases.ts has the new cases colours.per-stream and colours.foreign-value, and src/internal/runner/control-character-faults.test.ts has four more faulty runners with the exact ids each fails.

## Key decisions and why

- An uncleanable answer reaches the write as coloured: false in the Shown pair that compose passes to rendered; terminal.color still says what the stream does. — The approved plan has the runner drop the colours when it writes, and spec 5.10 has the hook told of its stream.
- shownAnswer is in run.ts, and cleaned-answer.ts exports cleanedForm alone. — With shownAnswer beside it, cleanedForm was an export that only tests imported, and the production report of Knip listed it as unused.
- cleanedForm also refuses accessors, properties that are not enumerable, and arrays with a hole or an extra key, which the plan does not name. — Each can hold a text that the walk would not clean, and the exact value would then be shown with colours.
- A value of undefined beside a document keeps the colours of its notes, as one without an output contract does. — The terminology of the spec says that an answer of nothing is not uncleanable, since it holds no text.

## Exact locations (file paths and exported names)

- src/internal/runner/cleaned-answer.ts — cleanedForm
- src/internal/control-characters.ts — withoutControls, withStylesAlone, withoutStylesOrControls, withoutStyles, escapedControls
- src/internal/runner/streams.ts — Host, streamOf
- src/internal/runner/run.ts — runner

## What a reader needs to know

- The kind document of streamOf still writes a document as given, and compose still decodes bytes with a decoder that drops a leading byte order mark: phase 05 changes both.
- A strip contract with an optional key whose declared name holds a control character decodes the cleaned form without that key: render does not see the field, and the answer keeps its colours. A contract that accepts a literal both with and without the character hands render the one without. Both were seen in a trial run, and no test pins them.
- In control-character-faults.test.ts, raw characters in text and a mark for each character now fail text.control-characters and both colours cases. The exact value handed to render also fails output.strip.reduced, because what run answered is not reduced by the contract either.
- In cases.ts, COLOURS, NO_COLOURS, BOTH_COLOURS, red and colouring(text) are module-local helpers that later cases can reuse. A local named row there, or decode in run.ts, shadows a module name, which the linter refuses.
- The comments of src/contracts/command.ts on render, notes and Terminal do not yet mention the cleaned answer or the separate streams: phase 07 edits that file.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/runner/cleaned-answer.ts
- [x] src/internal/runner/cleaned-answer.test.ts
- [x] src/internal/runner/colours.test.ts

### Planned to edit
- [x] src/internal/control-characters.ts
- [x] src/internal/control-characters.test.ts
- [x] src/internal/runner/streams.ts
- [x] src/internal/runner/run.ts
- [x] src/internal/runner/json.ts
- [x] src/internal/conformance/cases.ts
- [x] src/internal/runner/control-character-faults.test.ts

### Optional files touched
- src/internal/runner/outcomes.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-05",
  "model": "claude-sonnet-5-6",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-05-a-document-is-cleaned-on-a-terminal-only",
  "plannedFilesToCreate": [
    "src/internal/runner/document-control-characters.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/internal/runner/streams.ts",
    "src/internal/runner/run.ts",
    "src/internal/conformance/cases.ts",
    "src/internal/runner/control-character-faults.test.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/runner/faulty-runners.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(runner): clean a document on a terminal, and only there",
    "body": "A document written on a terminal has no control character, with or without\n--json. Redirected, piped or written with --out, it keeps its exact bytes,\na leading byte order mark included. The case document.control-characters\nholds every runner to it."
  },
  "title": "A document is cleaned on a terminal only"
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