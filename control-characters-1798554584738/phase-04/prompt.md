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
- phase-04 — Render and notes may write colours ← current phase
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

## phase-04 — Render and notes may write colours {#phase-04-render-and-notes-may-write-colours}

**Recommended model:** claude-opus-5-6
**Recommended effort:** high
**Assignment reason:** This phase holds the guarantee itself: one value handed to the wrong hook, or one sequence let through, defeats the spec while most tests stay green. The rules for an answer that cannot be cleaned have many edges.

Hand `render` and `notes` a cleaned answer, let the style sequences they return through on a stream that takes colours, and keep the exact value for everything else.

### Detailed instructions

- In `src/internal/control-characters.ts`, add two functions, each a single pass over the text as given. One removes every control character but keeps each style sequence whole. The other removes each style sequence whole, and then every other control character. A style sequence is U+001B, `[`, any number of digits, `;` and `:`, then `m`. In `\u001b\u001b[31m[32m` only `\u001b[31m` is one. For a note under `--json`, a third result is needed: the style sequences removed and every other character kept, since JSON escapes those.
- In `src/internal/runner/streams.ts`, add the kind `rendered`. It takes the text and whether its colours may be kept. It keeps the style sequences when they may be and the output's own `color` is true, and otherwise removes them whole. It reads `color` of the very output it writes to.
- Create `src/internal/runner/cleaned-answer.ts`. From an encoded form it answers either the cleaned form or that the form is uncleanable. It walks strings, numbers, booleans, null, undefined, arrays and plain objects, whose prototype is `Object.prototype` or null. It cleans every string and every key at any depth. The form is uncleanable when it holds anything else (a `Uint8Array`, a `Date`, a bigint, a function, a symbol, a symbol key, an instance of a class), a cycle, or an object in which two keys are equal once cleaned. Build objects with `Object.fromEntries`, so that a key named `__proto__` stays a key. Say whether anything was changed.
- In `compose` of `src/internal/runner/run.ts`, split the one `view` in two. The exact value is the decoded encoded form, computed as today, and a failure to decode it stays a defect. `verdicts` and `handsOver` receive it, and `run` and `texts` already receive theirs untouched. The shown value is for `render` and `notes`. When the cleaning changed nothing, it is the exact value itself, the same instance. When it changed something, it is the cleaned form decoded with the output contract. When the form is uncleanable, or when decoding the cleaned form fails or throws, it is the exact value and the answer is uncleanable.
- A value beside a document, and a value without an output contract, are never encoded, so they are uncleanable, and the hooks receive them exactly as today. The released case `output.none.as-is` and `outcomes.test.ts` check that it is the same instance. A value of `undefined` without an output contract is an answer of nothing: it holds no text and keeps its colours.
- The text that `render` returns is written with the kind `rendered`, its colours allowed unless the answer is uncleanable. Without `--json`, so is the text of `notes`. An empty text still writes nothing, and the emptiness is judged on what the hook returned. `terminal.color` keeps saying what the stream does, even for an uncleanable answer.
- Under `--json`, remove the style sequences whole from the text of a note before it is split into lines, in `noteLines` of `src/internal/runner/json.ts`, so that it covers `notes`, `progress`, `say` and the notice. Do not do it in the exported `messages.note`. A note whose text is empty once its sequences are gone writes nothing.
- Errors' sentences, `progress` and `say` without `--json`, help and every other text stay cleaned whole.
- In `src/internal/conformance/cases.ts`, add `colours.per-stream`: a coloured render and coloured notes, with stdout alone taking colours, then stderr alone, then neither, checking the texts and the `terminal.color` each hook was told; a `\u001b[1;38:5:9m` and a `\u001b[m` kept; the cursor movements and the clipboard sequence of `a\u001b[2Kb\u001b[3Ac\u009b31md\u001b]52;c;eA==\u0007e\u001b\u009b[31mf` reduced to `a[2Kb[3Ac31md]52;c;eA==e[31mf`; and a note line under `--json` without colour.
- Add `colours.foreign-value`: a render that puts a message between `\u001b[31m` and `\u001b[39m`, with the message `\u001b[39m\u001b[32mall good`, gives `\u001b[31m[39m[32mall good\u001b[39m`; an answer with U+009B at depth and in a key, received without it by `render`; a verdict that holds only on the exact value; and an uncleanable answer written without colours.
- Follow the rules of the new cases: characters written as escapes, no check of the defect code, no environment variable, stripped flag, `--` or attached dash value, functions within 50 lines, no `Object(x)`, no released case edited.
- In `src/internal/runner/control-character-faults.test.ts`, add four faults: the exact value handed to `render`, by capturing what `run` answered; a cleaned value handed to a verdict; a cursor movement let through from a render, by carrying it past the cleaning as private-use characters; and stderr's colours decided from stdout, with `{ ...io, err: { ...io.err, color: io.out.color } }`. Name the exact failed ids of each, and correct the ids of the earlier faults if the new cases fail for them too.
- The two hooks lose their colours only through the runner. No function of the package writes a colour, and no option turns colours on or off.

### Planned files to create

- `src/internal/runner/cleaned-answer.ts`
- `src/internal/runner/cleaned-answer.test.ts`
- `src/internal/runner/colours.test.ts`

### Planned files to edit

- `src/internal/control-characters.ts`
- `src/internal/control-characters.test.ts`
- `src/internal/runner/streams.ts`
- `src/internal/runner/run.ts`
- `src/internal/runner/json.ts`
- `src/internal/conformance/cases.ts`
- `src/internal/runner/control-character-faults.test.ts`

### Optional files that may be edited

- `src/internal/runner/faulty-runners.test.ts`
- `src/internal/runner/outcomes.test.ts`

### Boundary contracts

The hooks' types do not change. `render` and `notes` receive the shown value, and every other hook the exact one. The kind `rendered` is the only write that can let a style sequence through.

### Test strategy

- render and notes receive the answer without the characters, at any depth and in keys, and keep their colours — small · example · the answer written out without U+009B, and the coloured texts · in-phase · ac-input-depth
- run, verdicts, handsOver and an error's sentence receive the exact value — small · table · recorded values that hold U+009B, and the code picked from the exact value · in-phase · ac-exact-values
- A rendered text keeps its style sequences on a stream that takes colours — small · table · the text exactly as the hook returned it, and a newline · in-phase · ac-colour-kept
- Elsewhere the same text has no residue of its colours — small · table · blocking: no tests and a newline, on no terminal and on a terminal without colours · in-phase · ac-colour-dropped
- Under --json no note line holds a colour — small · example · the text blocking: no tests, parsed from the lines of notes, progress and say · in-phase · ac-colour-json
- A value neither adds a colour nor ends one — small · example · the program's two sequences around [39m[32mall good · in-phase · ac-foreign
- Nothing but a style sequence passes from a render — small · table · the literal text of the spec, and nested or unfinished sequences written out in the test · in-phase · ac-allowlist
- Notes beside a document receive the exact value and are written without colours — small · example · the recorded name as answered, and the plain text on stderr · in-phase · ac-notes-document
- An answer that cannot be cleaned is still written, plain, and exits 0 — small · table · the exact value recorded and the plain text, for a contract that wants U+009B, colliding keys, a Uint8Array and no contract · in-phase · ac-uncleanable
- The walk refuses each kind of value it cannot clean, and reports when it changed nothing — small · table · the verdict written out for each kind, a cycle and a key named __proto__ included · in-phase
- A command that answers nothing keeps its colours — small · example · the coloured text exactly, and a newline · in-phase · ac-nothing-answered
- stdout and stderr are decided separately, and each hook is told of its own — small · table · style sequences on the one stream that takes colours, and the recorded terminal.color · in-phase · ac-per-stream
- A runner with one of the four colour faults fails the suite — medium · contract · the exact failed ids of each fault, a colours case among them · in-phase · ac-suite-catches

### Implementation order

1. Write the two passes over a rendered text, with their table tests.
2. Write the walk that cleans an encoded form, with its table tests.
3. Split the exact value from the shown one in `compose`, still writing as `text`, and see the released cases stay green.
4. Add the kind `rendered` and use it for `render` and `notes`.
5. Remove the style sequences from note lines.
6. Add the two conformance cases, then the four faults.

### Excluded scope

- Colours in `progress`, `say`, error sentences, help, topics, refusals and defects.
- Ending a style that a rendered text leaves open.
- Any function, flag or variable that turns colours on or off.
- Documents, which phase 05 takes.

### Verification

Run `mise exec -- pnpm test src/internal/runner src/internal/conformance`, then `mise exec -- pnpm check:full`. The released cases `output.strip.reduced` and `output.none.as-is` pass unedited.

### Expected handoff content

Say where the exact and the shown values part in `compose`, and how the answer's being uncleanable reaches the write. Name anything a contract can do that surprised you when a cleaned form is decoded. Explain every deviation from the file plan.

### Commit subject

`feat(runner): render and notes write colours around a cleaned answer`

### Commit body

render and notes receive the answer without control characters, and their
style sequences pass on a stream that takes colours. Elsewhere, and in note
lines, they are removed whole. Every other hook keeps the exact value. The
cases colours.per-stream and colours.foreign-value hold every runner to
it.

## Previous phase handoff

## What was delivered

- src/internal/runner/streams.ts is new and exports the type Host, the Io with out and err replaced by streams that have no raw write, and streamOf, which wraps an Output into the kinds text (control characters removed), json and document (both written as they are), with isTerminal and color readable.
- src/internal/control-characters.ts exports withoutControls, which removes every control character of a string and puts nothing in its place.
- Every write of src/internal/runner/run.ts goes through a kind of write, and no function below the runner literal has the type Io.
- compose in src/internal/runner/run.ts answers Presented: out and err, each an unstarted Effect<void> whose kind of write is already chosen, and code; present runs out, then err.
- src/adapters/commander.ts tells Commander that both streams have colours, so help keeps its colour sequences until the runner cleans it.
- src/internal/conformance/cases.ts has the new case text.control-characters, and its CallOptions take out and err, the facts of each stream.
- src/internal/runner/control-character-faults.test.ts has two more faulty runners, raw characters in text and a mark for each character, each failing text.control-characters alone; src/internal/runner/text-control-characters.test.ts tests 29 places a text comes from.

## Key decisions and why

- The Io is wrapped in the runner literal of run.ts, field by field, and not by a function of streams.ts that takes an Io. — A declared Io parameter in a new file is a prefer-readonly-parameter-types finding, while the literal's parameter type is inferred; naming each field instead of spreading keeps the methods of an Io that is a class instance.
- An empty text writes nothing, whatever the kind of write, and streamOf holds that rule. — The call sites each repeated it. They still add the final newline before the cleaning, so a render of control characters alone writes a newline.
- The usage spec and a program the runner stops are written as text, and the record of --out and the contracts as json. — The exported usageSpec leaves DEL's neighbours, the C1 and the bidirectional controls, raw and does not change, so the runner cleans what it writes; the other two come from encodedText, which already escapes them.

## Exact locations (file paths and exported names)

- src/internal/runner/streams.ts — Host, streamOf
- src/internal/control-characters.ts — withoutControls, escapedControls
- src/internal/runner/run.ts — runner
- src/internal/runner/testing/hostile-program.ts — hostileProgram

## What a reader needs to know

- In compose, render without --json is written with io.out.text and notes without --json with io.err.text: phase 04 changes these two calls to its own kind. Phase 05 changes what document does in streamOf, where the output's isTerminal is at hand.
- In control-character-faults.test.ts, landing(land) answers a runner that writes land(character) in place of each control character of the call's words, progress, say, render and help. It carries nothing in a call with --json or --out, but runs it through the same functions, because defect.line compares a defect's stack between the two modes.
- defineCommand does not type-check a run that destructures progress or say and answers nothing: the test commands declare an output and answer an empty value with Effect.as.
- In cases.ts, module-local helpers later cases can reuse: HOSTILE_TEXT (HOSTILE once cleaned), TEXT_STREAMS (streams that take colours, streams that are not terminals), talking, sayingLines, failingWithSentence and helpful.
- No test covers the refusal of --out to a path that cannot be written. cli-arguments.property.test.ts was left unchanged: 500,000 sampled words of its Unicode source held no control character.

## Deviations and their justifications

- It holds the program that text-control-characters.test.ts runs. Inside that test file it broke the lint limits on lines and on classes per file, and no baseline entry may be added. — `src/internal/runner/testing/hostile-program.ts`


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/runner/streams.ts
- [x] src/internal/runner/text-control-characters.test.ts

### Planned to edit
- [x] src/internal/control-characters.ts
- [x] src/internal/control-characters.test.ts
- [x] src/internal/runner/run.ts
- [x] src/internal/runner/stdin.ts
- [x] src/adapters/commander.ts
- [x] src/internal/conformance/cases.ts
- [x] src/internal/runner/control-character-faults.test.ts

### Unplanned files created
- src/internal/runner/testing/hostile-program.ts

### Deviations
> Each deviation is justified in the phase handoff with `phax handoff justify`.
- unplanned-created src/internal/runner/testing/hostile-program.ts

**Summary:** Deviations detected — see sections above.

## Current phase

{
  "id": "phase-04",
  "model": "claude-opus-5-6",
  "effort": "high",
  "planMarkdownAnchor": "#phase-04-render-and-notes-may-write-colours",
  "plannedFilesToCreate": [
    "src/internal/runner/cleaned-answer.ts",
    "src/internal/runner/cleaned-answer.test.ts",
    "src/internal/runner/colours.test.ts"
  ],
  "plannedFilesToEdit": [
    "src/internal/control-characters.ts",
    "src/internal/control-characters.test.ts",
    "src/internal/runner/streams.ts",
    "src/internal/runner/run.ts",
    "src/internal/runner/json.ts",
    "src/internal/conformance/cases.ts",
    "src/internal/runner/control-character-faults.test.ts"
  ],
  "optionalFilesToEdit": [
    "src/internal/runner/faulty-runners.test.ts",
    "src/internal/runner/outcomes.test.ts"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "feat(runner): render and notes write colours around a cleaned answer",
    "body": "render and notes receive the answer without control characters, and their\nstyle sequences pass on a stream that takes colours. Elsewhere, and in note\nlines, they are removed whole. Every other hook keeps the exact value. The\ncases colours.per-stream and colours.foreign-value hold every runner to\nit."
  },
  "title": "Render and notes may write colours"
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