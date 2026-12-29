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
- phase-06 — A crash line is cleaned
  create: `src/internal/runner/write-defect.ts`, `src/internal/runner/write-defect.test.ts`
  edit: `src/commander.entry.ts`, `src/commander.entry.test.ts`
- phase-07 — The documentation says it ← current phase
  create: `docs/releases/next.md`
  edit: `README.md`, `examples/greet.ts`, `src/contracts/command.ts`, `docs/briefs/adopt-in-phax.md`, `docs/roadmap.md`, `docs/releases/README.md`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

## phase-07 — The documentation says it {#phase-07-the-documentation-says-it}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** medium

Tell a program's author what the runner does with text from elsewhere and how to write a colour, correct every sentence the change made false, and close the roadmap item.

### Detailed instructions

- Read `.claude/skills/write-docs/SKILL.md` and the file of `types/` for each page before writing, and follow them. When a paragraph changes, rewrite the whole paragraph. The repository is public, so write nothing private in it.
- In `README.md`, add the section `Text from elsewhere, and colours` after `A command's texts`. Section 11 of `docs/specs/2612291119-control-characters.md` gives its reader, its content and an example. It says that the runner removes from text the characters a terminal acts on, with nothing to turn on; that JSON escapes them, so a parser reads the original value; that a document is cleaned only when it is shown on a terminal; and that `render` and `notes` may write colours, around values that are already cleaned, which the runner keeps on a terminal while NO_COLOR is unset. It says that `run`, `verdicts` and `--json` keep the exact value, and that colours are always removed from every other text.
- In the example of `A command` in `README.md`, and in `examples/greet.ts`, show the crash function: `runner.run` in a `try`, and `writeDefect(process, error)` then `process.exitCode = 70` in the `catch`. The two stay the same program. Add `writeDefect` to the row of the runner in the table of `Three entries`.
- What `styleText` of `node:util` does was checked on Node 22.12.0, the lowest supported version, on 2026-12-29, in a pipe and on a terminal, so do not check it again. `styleText("red", "x")` gives `\u001b[31mx\u001b[39m` when stdout is a terminal, and `x` in a pipe or with NO_COLOR. With `{ stream: process.stderr }` it does the same from stderr. With `{ validateStream: false }` it gives the sequences everywhere, and `styleText(["bold", "red"], "x", { validateStream: false })` gives `\u001b[1m\u001b[31mx\u001b[39m\u001b[22m`.
- On these facts, the README's section shows `styleText("red", "blocking")` in `render`, and `styleText` with `{ stream: process.stderr }` in `notes`. It may say that `styleText` looks at stdout unless it is told of another stream, which is why `notes`, written on stderr, names it.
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

1. Rewrite the comments of the contract.
2. Write the README's section, with `styleText` as it was checked on Node 22.12.0, its example and its table, then `examples/greet.ts`.
3. Write the notes of the next version and the sentence that explains the file.
4. Update the brief of phax and tick the roadmap.

### Excluded scope

- The version in `package.json`, the tag and the publication, which are the maintainer's.
- Any change of behaviour. A fault found while documenting is reported in the handoff.
- Moving phax or holdline to the new version.

### Verification

Run `mise exec -- pnpm check:full`, which type-checks `examples/greet.ts`. Compare the program of the README with `examples/greet.ts` by eye. Read each new page once against the rules of the `write-docs` skill. What the README says of `styleText` matches the facts checked on Node 22.12.0, and its example for `notes` names `process.stderr`. A search of `src/` finds no comment that says a document's bytes are written as they are in both modes.

### Expected handoff content

Quote what the README says of `styleText`. Tell the maintainer that `docs/releases/next.md` waits to be renamed at the release. Explain every deviation from the file plan.

### Commit subject

`docs: say what the runner does with text from elsewhere`

### Commit body

The README shows how the runner cleans text, how to write a colour and how
to report a crash. The contract's comments, the notes of the next version
and phax's brief say what changes, and the roadmap item is ticked.

## Previous phase handoff

## What was delivered

- src/internal/runner/write-defect.ts exports writeDefect(host, error), which writes the defect line of a crash on host.stderr, cleaned of control characters.
- The runner's entry, src/commander.entry.ts, exports writeDefect beside runner and processIo, and src/commander.entry.test.ts pins the three values.
- src/internal/runner/write-defect.test.ts is new and tests the spec's example and each kind of thrown value.

## Key decisions and why

- q-crash-text is built as message: the line is 'defect: ', then the error's message alone, with no name and no stack. — The operator decided it, because phax and holdline already write the message alone.
- A thrown value that cannot be turned into text is written as 'defect: a thrown value that has no text'. — writeDefect must not throw while it reads the value, and String throws on an object without a prototype.

## Exact locations (file paths and exported names)

- src/internal/runner/write-defect.ts — writeDefect
- src/commander.entry.ts — writeDefect, processIo, HostProcess

## What a reader needs to know

- For the spec's example, an error with the message 'no' U+001B '[2K database', the exact line written is 'defect: no[2K database' followed by a newline.
- An Error with an empty message is written with its name, and a message that ends with a newline gets no second one.
- writeDefect writes nothing on stdout, sets no exit code and does not end the process; the program does that.
- writeDefect has no conformance case on purpose: it is the package's own function.
- Neither pnpm build nor scripts/package/verify.sh was run in phase-06, since the commands needed approval, so writeDefect has not been imported from a packed install.

## Deviations and their justifications

- (none)


## Previous phase file reconciliation

## PHAX File Reconciliation

### Planned to create
- [x] src/internal/runner/write-defect.ts
- [x] src/internal/runner/write-defect.test.ts

### Planned to edit
- [x] src/commander.entry.ts
- [x] src/commander.entry.test.ts

**Summary:** No deviations from the planned file lists.

## Current phase

{
  "id": "phase-07",
  "model": "claude-sonnet-5-6",
  "effort": "medium",
  "planMarkdownAnchor": "#phase-07-the-documentation-says-it",
  "plannedFilesToCreate": [
    "docs/releases/next.md"
  ],
  "plannedFilesToEdit": [
    "README.md",
    "examples/greet.ts",
    "src/contracts/command.ts",
    "docs/briefs/adopt-in-phax.md",
    "docs/roadmap.md",
    "docs/releases/README.md"
  ],
  "optionalFilesToEdit": [
    "src/internal/messages.ts",
    "src/internal/define.ts",
    "src/adapters/process-io.ts",
    "src/internal/runner/run.ts",
    "AGENTS.md"
  ],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "docs: say what the runner does with text from elsewhere",
    "body": "The README shows how the runner cleans text, how to write a colour and how\nto report a crash. The contract's comments, the notes of the next version\nand phax's brief say what changes, and the roadmap item is ticked."
  },
  "title": "The documentation says it"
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