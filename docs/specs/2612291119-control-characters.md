---
status: Draft
date: 2026-12-29
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
---
# Control characters removed from what the runner writes as text

## 1. Context

The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.

On 0.1.0, a command that answers the text `a\u001b[2Kb\u009bc\u202ed\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\u001b` only, and the other three are written raw.

A command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.

A renderer is handed the terminal's width and a `color` field, which says whether the terminal takes colours. The package itself writes no colour.

phax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29.

Ground read:

- `docs/briefs/control-characters.md` — The brief: what 0.1.0 writes (checked 2026-12-28 on the npm version), phax's fix of 2026-12-24, the four settled points and the four open questions.
- `src/internal/runner/run.ts` — Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. A document is written on stdout as the command gave it, with or without --json.
- `src/internal/messages.ts` — The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only.
- `src/internal/usage.ts` — The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw.
- `src/contracts/command.ts` — Terminal has `columns` and `color`, handed to `render` and `notes`. Document says its bytes go to stdout as they are, in both modes.
- `src/adapters/process-io.ts` — `color` is true when stdout is a terminal and NO_COLOR is unset. Nothing in the package reads it.
- `src/commander.entry.ts` — The runner's entry exports `runner`, `processIo` and `HostProcess`, and nothing for an error that reaches a program's main.
- `src/internal/conformance/cases.ts` — The released cases. `program.root-help` holds a literal typed `Terminal` with `color`. `document.unwrapped` and `out.path` hold documents without control characters.
- `README.md` — The page a program author reads. It says nothing of control characters or colours.
- `docs/briefs/adopt-in-phax.md` — phax takes the package byte for byte, and lists any difference in its release notes.

## 2. Problem

A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.

A program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.

## 3. Product goal

A person can read what any program built on the package writes as text, and nothing in it acts on their terminal. The program's author does nothing to get this, and every runner that passes the conformance suite gives the same text.

> A value a program shows is read by the person, never obeyed by their terminal.

## 4. Terminology

- **control character** — A character of the set phax removes at commit 6f20509: the C0 controls (U+0000 to U+001F) except newline and tab, DEL (U+007F), the C1 controls (U+0080 to U+009F) and the bidirectional controls (U+202E among them). Carriage return is one of them.
- **text** — Everything the runner writes on stdout or stderr for a call without `--json`. JSON printed by such a call is text too: the answer of a command without `render`, the record of `--out`, and the contracts of `--json-schema`.
- **runner-encoded JSON** — What the runner itself writes as JSON for a call with `--json`: the answer on stdout and the message lines on stderr. A document is not part of it, because the command wrote its bytes.
- **document** — The bytes a command answers through its `document` hook, written on stdout, or in a file with `--out <path>`.
- **escaped form** — A character written inside a JSON string as JSON allows, `\u009b` for U+009B, so that a parser reads the original character.

## 5. Functional requirements

### 5.1 Text holds no control character

WHILE a call is run without `--json`, THE runner SHALL remove every control character from everything it writes on stdout and stderr.

### 5.2 Every other character is kept

The runner SHALL write every other character of a text, newline and tab included, unchanged and in order, with nothing in place of a removed character.

### 5.3 Nothing to turn on or off

The runner SHALL apply the removal to every program, with no declaration, call or option that turns it on or off.

### 5.4 A command reads its values whole

The runner SHALL hand a command's hooks their values with any control character still in them.

### 5.5 JSON escapes the characters

WHILE a call is run with `--json`, THE runner SHALL write every control character of the runner-encoded JSON in its escaped form.

### 5.6 A document on stdout is text

WHEN a command answers a document on stdout without `--json`, THE runner SHALL remove the document's control characters as it does for any text.

### 5.7 A document under --json is exact

WHEN a command answers a document on stdout with `--json`, THE runner SHALL write the document's bytes as the command gave them.

### 5.8 A document in a file is exact

WHEN a command's document is written with `--out <path>`, THE runner SHALL write the document's bytes to the file as the command gave them.

### 5.9 A renderer is offered no colour

The contract SHALL describe the terminal to a renderer by its width only, with no `color` field.

### 5.10 A crash outside the runner is cleaned

WHEN a program hands the package an error that reached its main, THE package SHALL write the error's defect text on stderr with its control characters removed.

### 5.11 The suite holds every runner to it

IF a runner writes a control character that this spec removes or escapes THEN the conformance suite SHALL report a failed case for that runner.

## 6. Surface

### cli: <program> <command> — normative

Summary: Text a program shows can no longer erase, recolour or reorder what is on your terminal, because the characters a terminal acts on are removed from it.

before:

    # The control characters are shown here as \u escapes.
    $ tool show
    stdout: a\u001b[2Kb\u009bc\u202ed\u007fe

after:

    $ tool show
    stdout: a[2Kbcde

### cli: <program> <command> --json — normative

Summary: A JSON answer or message is safe to read in a terminal, and a parser still reads the same value from it.

before:

    # U+009B, U+202E and U+007F are in the output raw, shown here as <U+...>.
    $ tool show --json
    {
      "text": "a\u001b[2Kb<U+009B>c<U+202E>d<U+007F>e"
    }

after:

    $ tool show --json
    {
      "text": "a\u001b[2Kb\u009bc\u202ed\u007fe"
    }

### cli: <program> <command> (a command that answers a document) — normative

Summary: A document printed on your terminal is cleaned like any other text, and `--json` or `--out <path>` gives you its exact bytes.

before:

    # The document holds U+009B, shown here as <U+009B>.
    $ tool export
    name: a<U+009B>b
    $ tool export --json
    name: a<U+009B>b
    $ tool export --out doc.txt   # doc.txt holds: name: a<U+009B>b

after:

    $ tool export
    name: ab
    $ tool export --json
    name: a<U+009B>b
    $ tool export --out doc.txt   # doc.txt holds: name: a<U+009B>b

### package: Terminal — normative

Summary: A renderer is told the width of the terminal and no longer whether it takes colours, since colour sequences are removed from text.

before:

    interface Terminal {
      readonly columns: number;
      readonly color: boolean;
    }

after:

    interface Terminal {
      readonly columns: number;
    }

### package: writeDefect, from @lbdremy/command-contract/commander — indicative

Summary: A program can report an error that escaped the runner without letting the error's text act on the terminal.

    import { processIo, runner, writeDefect } from "@lbdremy/command-contract/commander";

    try {
      process.exitCode = await Effect.runPromise(runner.run(program, processIo(process)));
    } catch (error) {
      writeDefect(process, error);
      process.exitCode = 70;
    }

    // stderr, for an error whose message is "no\u001b[2K database":
    // defect: no[2K database

### package: conformance(runner) — indicative

Summary: The conformance suite tells you when your own runner lets a control character through.

    New case ids, beside the released ones:
      text.control-characters
      json.control-characters
      document.control-characters

## 7. Non-goals

- Asking a program to check or clean its values before it shows them.
- The bytes a command writes to files of its own.
- What a program writes to the process itself, without the runner, other than through the crash function.
- Recognising whole escape sequences: only the control characters go, so `\u001b[2K` leaves the visible text `[2K`.
- Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.
- Letting colour sequences through, because a value could then hide or fake a line with them.
- Keeping the exact value in JSON printed without `--json`: it is text, so the characters are removed from it. `--json` gives the exact answer.
- Releasing the version that holds the change, and moving phax or holdline to it.

## 8. Acceptance criteria

### An answer is cleaned

Given a command whose render returns `a\u001b[2Kb\u009bc\u202ed\u007fe`, when it is called without `--json`, then stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0. (refs §5.1, §5.2)

### Every kind of write is cleaned

Given a program that puts `a\u001b[2Kb\u009bc\u202ed\u007fe` in turn in a command's help, a topic, `notes`, `progress`, `say`, an error's sentence, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call, when each call is made without `--json`, then neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent. (refs §5.1)

### The printed contracts and usage spec are cleaned

Given a program whose command summary and output description hold U+009B, U+202E and U+007F, when `<program> --json-schema`, `<program> <command> --json-schema` and `<program> --usage-spec` are called, then no output holds a control character, and both `--json-schema` outputs parse as JSON. (refs §5.1)

### Other characters are kept

Given a render that returns a text with newlines, tabs, accents, an emoji and right-to-left letters, and no control character, when the command is called without `--json`, then stdout is that text and a newline, character for character. (refs §5.2)

### A carriage return is removed

Given a render that returns `one\r\ntwo\rthree`, when the command is called without `--json`, then stdout is `one\ntwothree` and a newline. (refs §5.1, §5.2)

### A program written for 0.1.0 is protected as it is

Given the README's program, with no change to its source, when it is called with a name that holds `\u001b[2K`, then stdout shows the greeting with `[2K` and without U+001B. (refs §5.3)

### Hooks receive the original value

Given a command that takes an argument, answers it, and records what `run` and `render` receive, when it is called without `--json` with an argument that holds U+009B, then both recorded values hold U+009B, and stdout does not. (refs §5.4)

### A JSON answer escapes and keeps the value

Given a command whose output is `{ text }` with `a\u001b[2Kb\u009bc\u202ed\u007fe`, when it is called with `--json`, then stdout holds the literal text `a\u001b[2Kb\u009bc\u202ed\u007fe` with each character escaped, holds no raw control character, and parses to the original value. (refs §5.5)

### JSON message lines escape and keep the value

Given calls that write a `note`, a `written`, an `error`, a `refused` and a `defect` line whose texts hold U+009B, U+202E and U+007F, when each is made with `--json`, then stderr holds no raw control character, and each line parses to an object that holds the original characters. (refs §5.5)

### JSON without these characters does not change

Given a command whose answer holds no control character, when it is called with `--json`, then stdout is byte for byte what 0.1.0 writes. (refs §5.5)

### A document on stdout is cleaned

Given a command that answers a document holding `a\u009bb`, once as a string and once as UTF-8 bytes, when it is called without `--json`, with no `--out` and then with `--out -`, then stdout holds the document with `ab` in its place, and no newline is added. (refs §5.6)

### A document under --json is exact

Given the same command, when it is called with `--json` and no `--out`, then stdout equals the document as the command gave it, U+009B included. (refs §5.7)

### A document in a file is exact

Given the same command, when it is called with `--out doc.txt`, without and with `--json`, then the file holds the document's bytes as given, U+009B included, and the record's digest is the digest of those bytes. (refs §5.8)

### The colour field is gone

Given a command whose render reads `terminal.color`, and one whose render reads `terminal.columns`, when both are type-checked, then the first is a type error and the second is not. (refs §5.9)

### A crash line is cleaned

Given an error whose message is `no\u001b[2K database\u202e`, when a program hands it to `writeDefect` with its process, then stderr starts with `defect: ` and ends with a newline, holds `no[2K database` and no control character, and stdout is empty. (refs §5.10)

### The package's runner passes the suite

Given the runner of `@lbdremy/command-contract/commander`, when `conformance(runner)` runs, then every case holds, the new ones included. (refs §5.11)

### A faulty runner fails the suite

Given a runner that leaves control characters in text, one that leaves them raw in runner-encoded JSON, and one that puts a visible mark in place of a removed character, when `conformance(runner)` runs on each, then each report holds a failed case among the new ones. (refs §5.11, §5.2)

## 9. Open questions

### q-colour — What becomes of `Terminal.color`, now that colour sequences are removed from text?

- drop — The field leaves the contract, and a program writes no colours. — abandons: Coloured output, which 0.1.0 allows: a renderer that reads `terminal.color` stops type-checking, and its author has nothing to use instead.
- marked — A renderer marks the parts that are its own styling, and the runner cleans only the rest. — abandons: The guarantee itself: a program that marks a part holding a foreign value sends its escape sequences to the terminal, and the runner cannot tell.
- named-styles — A renderer names a style from a closed list, such as bold or red, and the runner writes the sequence around the cleaned text. — abandons: A small change: `render`, `notes` and error sentences need a styled form beside plain text, designed before any program has asked for it, while `adopt-in-phax` waits.

Recommendation: drop — The loss is acceptable because phax writes no colours and the README never offers them. Whether holdline reads the field was not checked. Dropping it leaves no way around the protection, and `named-styles` can be added later without weakening it. One cost to accept: the released case `program.root-help` types a literal as `Terminal` with `color`, so that line loses the field although the rule is that a released case is never edited. What the case checks stays the same.

### q-json — With `--json`, are the control characters that JSON leaves raw (DEL, C1, bidirectional) written in their escaped form?

- escape — The runner writes them as `\u` escapes in the answer and the message lines. — abandons: The bytes of phax's `--json` answers that hold these characters: `adopt-in-phax` must list the difference, and a tool that compares or hashes raw answers sees one.
- raw — The JSON stays as it is today. — abandons: The protection of a person who reads `--json` in a terminal: a raw U+009B starts an escape sequence there, on terminals that act on C1 controls, exactly as in text.

Recommendation: escape — A parser reads the same value, so only the bytes of rare answers change, and one line in phax's release notes covers it. It also makes `--json` the call that is both safe and exact, which matters because JSON printed without `--json` loses the characters.

### q-document-stdout — Is a document written on stdout cleaned? The contract says today that its bytes go out as they are in both modes, while phax's fix cleans every write without `--json`.

- clean-text — Cleaned without `--json`, exact with it. — abandons: The same bytes from `tool export > file` and `tool export --out file`: a document that holds these characters is changed silently by a redirection.
- exact — Exact in both modes, as the contract says today. — abandons: The protection for every command that answers a document: foreign text in it drives the terminal, and phax loses what it has today.
- clean-both — Cleaned in both modes. — abandons: Any exact document on stdout: a program that reads one through `--json` gets a changed document, whose digest no longer matches.

Recommendation: clean-text — It keeps the rule that text is always safe and matches phax. The loss touches only documents that hold these characters, and `--json` and `--out` both give the exact bytes. It leaves one gap: a document shown on a terminal with `--json` is not cleaned, because the runner cannot escape bytes whose format it does not know.

### q-document-file — Does a document written with `--out <path>` stay as the command gave it?

- exact — The file holds the document's bytes unchanged. — abandons: Protection when the file is later shown in a terminal, with `cat` for example.
- clean — The file is cleaned like text. — abandons: The document's integrity: the file differs from what the command answered, with no way left to get the exact bytes in a file from the runner.

Recommendation: exact — A file is not a terminal, and what shows it later is another program's concern. The written-file record states the digest of the document, so the bytes must be the command's.

### q-crash — Does the package offer a function that writes the line for an error that reaches a program's main, as phax's `writeDefect` does?

- offer — The runner's entry exports the function, and the program calls it in its own catch. — abandons: A smaller public surface: the package takes on one more function to keep stable, for errors that happen outside its runner.
- each-program — Each program writes that line itself. — abandons: The protection on that path: each program must remember to clean the error's text, and one that lets Node print the error does not clean it.

Recommendation: offer — The settled reason for cleaning in the runner applies here too: a protection each program must remember is one a program will forget. phax also needs the function to delete its own copy. A program must still call it, so the README's example should show it.

## 9b. Arbitrated questions

None.

## 10. Implementation-planning note

Settled:

- The runner does it for every program, and a program has nothing to call or turn on for what the runner writes.
- The set of characters is phax's, with newline and tab kept.
- A character is removed, not replaced by a visible mark.
- New conformance cases hold every runner to it.

Left open:

- The exact list of bidirectional controls. phax's file `src/domain/text/controlCharacters.ts` at commit 6f20509 decides it, and it was not read for this spec. The plan copies the list from there and names each code point in the tests.
- The ids of the new conformance cases and how they are split.
- The name, signature and exact text of the crash function. phax's `writeDefect` at the same commit is the model, because phax's own line must not change.
- Whether the README's example and `examples/greet.ts` show the crash function in the main example or in a snippet of its own.

Constraints:

- The requirements and surface are written on the recommended option of each open question. A different decision on q-colour, q-json, q-document-stdout, q-document-file or q-crash revises the matching requirement, surface element and criteria.
- The cleaning covers every write by construction, so that a write added later cannot skip it.
- The conformance suite stays free of Node and of a test runner, and `process` is read in `src/adapters/process-io.ts` only.
- No released conformance case is edited, except the `color` field of the literal in `program.root-help` if q-colour is decided as recommended.
- Comments of the contract that the change makes false are rewritten, such as the one on `Document` that says its bytes are written as they are in both modes.
- The change to the contract is stated for the release notes of the next minor version: `color` gone, carriage returns removed from text, and the new `--json` bytes. The version, the tag and the publication stay the maintainer's.
- The roadmap item `control-characters` is ticked in the same change, and `docs/briefs/adopt-in-phax.md` names the `--json` difference if q-json is decided as recommended.
- `pnpm check:full` passes with no baseline entry added.

## 11. Docs page

Page: README.md, a new section "Text from elsewhere" after "A command's texts"

Reader: A program author whose commands show text they did not write, and who wants to know what the runner does with it and how to get the exact value.

Example: A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. Newlines and tabs are kept, and colour sequences are removed with the rest.

If `tool show` answers `a\u001b[2Kb`, the terminal shows `a[2Kb`. With `--json` the characters are escaped instead, so a parser still reads the original value. A document that you write with `--out` keeps its exact bytes.
