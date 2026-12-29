---
status: Draft
source-spec: docs/specs/2612291119-control-characters.md
completes-spec: true
---
# Control characters

The runner stops writing characters that drive a terminal. Text is cleaned whole, the runner's JSON escapes the characters, a document is cleaned only on a terminal, and `render` and `notes` may write colours around values that were cleaned first.

The plan runs in seven phases. Phase 01 changes the shape of `Io`, so that each output stream carries what is known of it. Phase 02 escapes the JSON. Phase 03 makes every write of the runner choose a kind, and cleans text by construction. Phase 04 lets colours through in rendered text and splits the exact answer from the cleaned one. Phase 05 decides on documents by stream. Phase 06 adds `writeDefect`. Phase 07 writes the documentation.

Terms used in every phase:

- **Control character**: U+0000 to U+001F except U+0009 and U+000A, U+007F to U+009F, U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069.
- **Cleaned**: control characters removed, with nothing in their place. `\u001b[31m` leaves `[31m`.
- **Style sequence**: U+001B, `[`, any number of digits, semicolons and colons, then `m`.
- **Escaped form**: the C0 controls as `JSON.stringify` writes them today, any other control character as `\u` and four lower-case hexadecimal digits.
- **Takes colours**: a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set.

Four places where a criterion or the spec's sample meets something else in the code were found while planning, and the arbitrations below settle how each is handled: Commander strips colours itself, the contracts hold no summary, a leading byte order mark is dropped today, and the crash line of the sample shows less than the runner's own defect text.

## Gate profile

`standard`

## Required commands

- (none)

None. Every phase works with the commands the repository already has, and no phase needs a new one granted. Node 22.12 is the one exception to watch: phase 07 uses it only if it is already installed, and otherwise hands a check to the operator.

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
- **The contracts hold no summary, although a criterion expects one.** The criterion on the record and the contracts (ac-json-others) says the contracts parse to the summary as declared. The catalogue of `src/internal/catalogue.ts` has no summary, and the released case `catalogue.command` pins its keys. No key is added. The rule is proved instead on a schema's `description` that holds U+009B and U+007F, which the contracts do carry, while the summary holds them too and must leave nothing raw. Loss accepted: the letter of that one clause.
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

---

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

---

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
- New test files import neither `node:*` nor `fast-check`, which the steme baseline accepts file by file. Use tables over every code unit instead.
- The contracts of a command hold no summary (`src/internal/catalogue.ts`), although the spec's criterion speaks of one. Do not add the key: the released case `catalogue.command` pins the entry. Prove the rule on the `description` of a schema, with the characters in the summary too.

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

---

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

---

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

---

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

---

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

---

## phase-07 — The documentation says it {#phase-07-the-documentation-says-it}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** medium

Tell a program's author what the runner does with text from elsewhere and how to write a colour, correct every sentence the change made false, and close the roadmap item.

### Detailed instructions

- Read `.claude/skills/write-docs/SKILL.md` and the file of `types/` for each page before writing, and follow them. When a paragraph changes, rewrite the whole paragraph. The repository is public, so write nothing private in it.
- In `README.md`, add the section `Text from elsewhere, and colours` after `A command's texts`. Section 11 of `docs/specs/2612291119-control-characters.md` gives its reader, its content and an example. It says that the runner removes from text the characters a terminal acts on, with nothing to turn on; that JSON escapes them, so a parser reads the original value; that a document is cleaned only when it is shown on a terminal; and that `render` and `notes` may write colours, around values that are already cleaned, which the runner keeps on a terminal while NO_COLOR is unset. It says that `run`, `verdicts` and `--json` keep the exact value, and that colours are always removed from every other text.
- In the example of `A command` in `README.md`, and in `examples/greet.ts`, show the crash function: `runner.run` in a `try`, and `writeDefect(process, error)` then `process.exitCode = 70` in the `catch`. The two stay the same program. Add `writeDefect` to the row of the runner in the table of `Three entries`.
- Check what `styleText` of `node:util` does on Node 22.12 before the README says anything of it. The types of Node 26 say that it checks `process.stdout` by default (`validateStream: true`). See whether a 22.12 is already installed, and install none. If there is one, run with it, in a terminal and through a pipe: `node -e 'const { styleText } = require("node:util"); console.log(JSON.stringify([styleText("red", "x"), styleText("red", "x", { stream: process.stderr }), styleText("red", "x", { validateStream: false })]))'`.
- If no 22.12 is installed, say so in the handoff with that exact command, for the operator to run before the merge. The README then shows `styleText("red", "blocking")` in `render` and names `{ stream: process.stderr }` for `notes`, which are right whatever 22.12 does, since the runner removes any colour a stream does not take. It claims nothing of 22.12 itself.
- In `src/contracts/command.ts`, rewrite the comments that are no longer true. `Document` says that its bytes go to stdout as they are in both modes: they do when stdout is no terminal, and in a file. `Terminal` says that it is read once and handed to every renderer: `color` now speaks of stdout for `render` and of stderr for `notes`. The comments of `render`, `notes` and `document` say what each receives and what becomes of the characters and colours it returns. Those of `say` and of the errors' sentences say that the text is cleaned whole. Then search `src/` for other comments the change made false, in `messages.ts`, `define.ts`, `process-io.ts` and `run.ts` among them.
- In `docs/briefs/adopt-in-phax.md`, list the differences from phax's own copy: a redirected or piped document stays exact, where phax cleans it; all the JSON escapes these characters, where phax removes them or leaves them raw; and `render` and `notes` may write colours. Say that the package now holds the exception `control-characters`.
- In `docs/roadmap.md`, tick `control-characters` in the form of the items above it, `- [x] **`control-characters`** (<date>) — …`, with the date of the commit.
- Create `docs/releases/next.md`, the notes of the next minor version without its number, in the manner of `docs/releases/0.1.0.md`. It says what changes for a program and what to do: the new shape of `Io`, for one that builds its own; the cleaned answer that `render` and `notes` receive; `terminal.color`, which speaks of stderr in `notes`; the carriage returns removed from text; documents cleaned on a terminal; the new bytes of JSON, `encodedText` and `messages` included; and `writeDefect`. It names the five new conformance cases for whoever writes a runner. In `docs/releases/README.md`, say in one sentence that `next.md` holds the notes of the version to come and is renamed when it is released.
- Change no version, no tag, and nothing about the publication.

### Planned files to create

- `docs/releases/next.md`

### Planned files to edit

- `README.md`
- `examples/greet.ts`
- `src/contracts/command.ts`
- `docs/briefs/adopt-in-phax.md`
- `docs/roadmap.md`
- `docs/releases/README.md`

### Optional files that may be edited

- `src/internal/messages.ts`
- `src/internal/define.ts`
- `src/adapters/process-io.ts`
- `src/internal/runner/run.ts`
- `AGENTS.md`

### Test strategy

- (none)

### Implementation order

1. Check `styleText` on Node 22.12, or prepare the check for the operator.
2. Rewrite the comments of the contract.
3. Write the README's section, its example and its table, then `examples/greet.ts`.
4. Write the notes of the next version and the sentence that explains the file.
5. Update the brief of phax and tick the roadmap.

### Excluded scope

- The version in `package.json`, the tag and the publication, which are the maintainer's.
- Any change of behaviour. A fault found while documenting is reported in the handoff.
- Moving phax or holdline to the new version.

### Verification

Run `mise exec -- pnpm check:full`, which type-checks `examples/greet.ts`. Compare the program of the README with `examples/greet.ts` by eye. Read each new page once against the rules of the `write-docs` skill. A search of `src/` finds no comment that says a document's bytes are written as they are in both modes.

### Expected handoff content

Say whether `styleText` was checked on Node 22.12 and what it did, or give the operator the exact command to run before the merge and what the README avoids claiming until then. Tell the maintainer that `docs/releases/next.md` waits to be renamed at the release. Explain every deviation from the file plan.

### Commit subject

`docs: say what the runner does with text from elsewhere`

### Commit body

The README shows how the runner cleans text, how to write a colour and how
to report a crash. The contract's comments, the notes of the next version
and phax's brief say what changes, and the roadmap item is ticked.
