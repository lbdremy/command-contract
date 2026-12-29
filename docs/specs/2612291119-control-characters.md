---
status: Draft
date: 2026-12-29
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
---
# Control characters removed from what the runner writes as text

## 1. Context

The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.

On 0.1.0, a command that answers the text `a\u001b[2Kb\u009bc\u202ed\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\u001b` only, and the other three are written raw. The same is true of the JSON printed without `--json`: the answer of a command without `render`, the record of `--out` and the contracts of `--json-schema`.

A command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.

A renderer is handed the terminal's width and a `color` field, and writes its own escape sequences if it wants colours. The field is read from stdout alone, so `tool 2> log` run in a terminal says that colours are fine for the log too. The package itself writes no colour. Checked on 2026-12-29, neither holdline nor phax reads the field in a command or writes a colour.

A program hands the runner an `Io`, usually from `processIo`. holdline hands one whose `out` is its `err`, to write its help on stderr.

phax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, documents included, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29, and prints its own crash line without cleaning it.

Ground read:

- `docs/briefs/control-characters.md` — The brief: what 0.1.0 writes (checked 2026-12-28 on the npm version), phax's fix of 2026-12-24, the four settled points and the four open questions.
- `src/internal/runner/run.ts` — Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. Help is written as text even when the call has --json. A document is written on stdout as the command gave it, with or without --json, after its bytes are decoded as UTF-8.
- `src/internal/messages.ts` — The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only.
- `src/index.ts` — The contract's entry exports `encodedText` and `messages`, the functions that write that JSON, and the types `Io`, `Terminal` and `ErrorText`.
- `src/internal/usage.ts` — The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw.
- `src/contracts/command.ts` — Terminal has `columns` and `color`, handed to `render` and `notes`. `render`, `notes`, `progress`, `say` and error sentences are strings. Document says its bytes go to stdout as they are, in both modes.
- `src/adapters/process-io.ts` — `color` is true when stdout is a terminal and NO_COLOR is unset (an empty NO_COLOR counts as set). Nothing is read of stderr. Nothing in the package reads `color`.
- `src/commander.entry.ts` — The runner's entry exports `runner`, `processIo` and `HostProcess`, and nothing for an error that reaches a program's main.
- `src/internal/conformance/cases.ts` — Two released cases hold a literal with `color: false`. `program.root-help` (line 3114) types it as `Terminal` and compares the root help. `output.strip.reduced` (line 4779) compares it with what `render` received. `document.unwrapped`, `out.path` and `out.dash` hold documents without control characters.
- `README.md` — The page a program author reads. It says nothing of control characters or colours.
- `docs/briefs/adopt-in-phax.md` — phax takes the package byte for byte, and lists any difference in its release notes.

## 2. Problem

A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.

A program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.

Removing every sequence also removes the colours that `terminal.color` invites a program to write. In a string, the runner cannot tell the author's colour from one that a value brought with it.

## 3. Product goal

A person can read what any program built on the package shows, and nothing in it acts on their terminal. The runner sanitizes completely by default, and the program's author does nothing to get this. Anything more is an explicit exception that the author writes, and it never applies to text that came from elsewhere: a foreign value is cleaned even inside a piece the author styled. Colours are the first and only exception. Every runner that passes the conformance suite gives the same output.

> The runner sanitizes everything by default, and only the program's own author can add to that, never a value the program shows.

## 4. Terminology

- **control character** — A character of the set phax removes at commit 6f20509, by code unit: U+0000 to U+001F except U+0009 (tab) and U+000A (newline); U+007F to U+009F; U+061C, U+200E and U+200F; U+202A to U+202E; U+2066 to U+2069. Carriage return is one of them.
- **cleaned** — Written with its control characters removed and nothing in their place.
- **the runner's JSON** — What the runner itself writes as JSON, with or without `--json`: a command's answer in its encoded form, the record of `--out`, the contracts of `--json-schema`, and the message lines of stderr.
- **document** — The bytes a command answers through its `document` hook, written on stdout (`--out -` is stdout), or in a file with `--out <path>`.
- **text** — Everything the runner writes on stdout or stderr that is neither its JSON nor a document: help, version, topics, the usage spec, rendered answers, notes, refusals, error sentences and defects.
- **escaped form** — A control character written inside a JSON string so that a parser reads the original: the C0 controls as today, any other as `\u` and four lower-case hexadecimal digits, `\u009b` for U+009B.
- **style** — One of a closed list: `red`, `green`, `yellow`, `blue`, `cyan`, `bold`, `dim`. The runner starts them with `\u001b[31m`, `32m`, `33m`, `34m`, `36m`, `1m` and `2m`, and ends a colour with `\u001b[39m`, bold and dim with `\u001b[22m`.
- **styled text** — A text made with the package's own functions, which holds pieces and the style of each. It is a different kind of value from a string.
- **takes colours** — Said of a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set, as today.

## 5. Functional requirements

### 5.1 Text holds no control character

The runner SHALL remove every control character from the text it is given before it writes it, whatever the call's options and wherever the stream leads.

### 5.2 Every other character is kept

The runner SHALL write every other character of a text, newline and tab included, unchanged and in order, with nothing in place of a removed character.

### 5.3 Nothing to turn on or off

The runner SHALL apply the removal to every program, with no declaration, call or option that turns it on or off.

### 5.4 A command reads its values whole

The runner SHALL hand a command's hooks their values with any control character still in them.

### 5.5 JSON escapes the characters

The runner SHALL write every control character of its JSON in its escaped form, with or without `--json`.

### 5.6 The exported JSON functions escape too

WHEN a program calls `encodedText` or a function of `messages`, THE package SHALL return the JSON with every control character in its escaped form.

### 5.7 A document on a terminal is cleaned

WHILE stdout is a terminal, THE runner SHALL remove the control characters of a document it writes there, with or without `--json`.

### 5.8 A redirected or piped document is exact

WHILE stdout is not a terminal, THE runner SHALL write a document there with the bytes the command gave, with or without `--json`.

### 5.9 A document in a file is exact

WHEN a command's document is written with `--out <path>`, THE runner SHALL write the document's bytes to the file as the command gave them.

### 5.10 A command may style its text

The contract SHALL accept either a plain string or a styled text from `render` and `notes`, in `progress` and `say`, and as the sentence of a declared error, its `out` and `err` form included.

### 5.11 Styles reach a terminal that takes colours

WHILE a stream takes colours and the call has no `--json`, THE runner SHALL write each styled piece on that stream between the sequences that start and end its style.

### 5.12 Elsewhere the same text is plain

IF a stream does not take colours or the call has `--json` THEN the runner SHALL write a styled text as the same text with no style sequence.

### 5.13 Each stream decides for itself

The runner SHALL decide on styles, and on cleaning a document, from what the `Io` says of the very stream it writes to.

### 5.14 A style ends with its piece

WHEN a styled piece ends, THE runner SHALL give what follows the style of the text around the piece, or none.

### 5.15 A styled value is cleaned

IF a value inside a styled text or a styled piece holds a control character THEN the runner SHALL remove it as in any text.

### 5.16 A style is known by its kind

The runner SHALL treat as styled only what the package's own functions made, never a string for the sequences in it nor a decoded value for its fields.

### 5.17 A renderer has no colour to decide

The contract SHALL describe the terminal to a renderer by its width only, with no `color` field.

### 5.18 processIo reads each stream

`processIo` SHALL say of stdout and of stderr, each read on its own, whether it is a terminal and whether it takes colours.

### 5.19 A crash outside the runner is cleaned

WHEN a program hands the package an error that reached its main, THE package SHALL write the error's defect text on stderr with its control characters removed.

### 5.20 The suite holds every runner to it

IF a runner breaks a rule of this spec on text, JSON, documents or styles THEN the conformance suite SHALL report a failed case for that runner.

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

### cli: <program> <command> (a JSON answer, message or contract) — normative

Summary: All the JSON a program prints, with or without `--json`, is safe to read in a terminal, and a parser still reads the same value from it.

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

Summary: A document printed on your terminal is cleaned, and it keeps its exact bytes when you redirect it, pipe it or write it with `--out <path>`.

before:

    # The document holds U+009B, shown here as <U+009B>.
    $ tool export
    name: a<U+009B>b

after:

    $ tool export
    name: ab
    $ tool export --json
    name: ab
    $ tool export > doc.txt         # doc.txt holds: name: a<U+009B>b
    $ tool export --out doc.txt     # doc.txt holds: name: a<U+009B>b

### package: styled, red, green, yellow, blue, cyan, bold, dim, from @lbdremy/command-contract — indicative

Summary: A command can say which piece of its text is coloured, bold or dim, and the runner writes the colour only where it can be seen.

before:

    render: (finding, terminal) =>
      terminal.color
        ? `\u001b[31mblocking\u001b[39m: ${finding.message}`
        : `blocking: ${finding.message}`,

after:

    import { bold, defineCommand, red, styled } from "@lbdremy/command-contract";

    // in defineCommand({ ... })
    render: (finding) => styled`${red("blocking")}: ${finding.message}`,
    notes: () => "a plain string still works",
    texts: { NotFound: ({ id }) => styled`no finding ${bold(id)}` },

### cli: <program> <command> (a command that styles its text) — normative

Summary: You see a program's colours on a terminal, plain text in a pipe or with NO_COLOR, and never a colour that came from a value.

    # On a terminal. U+001B is shown here as \u001b.
    $ tool check
    \u001b[31mblocking\u001b[39m: no tests
    $ tool check | cat
    blocking: no tests
    $ NO_COLOR=1 tool check
    blocking: no tests
    $ tool check --json
    {
      "message": "no tests"
    }

    # The message is now "\u001b[32mall good".
    $ tool check
    \u001b[31mblocking\u001b[39m: [32mall good

### package: Terminal — normative

Summary: A renderer is told the width of the terminal and no longer whether it takes colours, since the runner decides that.

before:

    interface Terminal {
      readonly columns: number;
      readonly color: boolean;
    }

after:

    interface Terminal {
      readonly columns: number;
    }

### package: Io — indicative

Summary: An `Io` you build yourself says of each output stream whether it is a terminal and whether it takes colours, and `out` can still be `err`.

before:

    interface Io {
      // ...
      readonly terminal: Terminal;
      readonly out: (text: string) => Effect.Effect<void>;
      readonly err: (text: string) => Effect.Effect<void>;
    }

after:

    interface Output {
      readonly write: (text: string) => Effect.Effect<void>;
      readonly isTerminal: boolean;
      readonly color: boolean;
    }

    interface Io {
      // ...
      readonly terminal: Terminal;
      readonly out: Output;
      readonly err: Output;
    }

    // Help on stderr, with what is known of stderr:
    const io = processIo(process);
    runner.run(program, { ...io, out: io.err });

### package: encodedText and messages — normative

Summary: A program that writes JSON with `encodedText` or `messages` gets the control characters escaped, so its JSON is safe to print and parses to the same value.

before:

    messages.note("a\u009bb");
    // {"kind":"note","text":"a<U+009B>b"}     U+009B is raw

after:

    messages.note("a\u009bb");
    // {"kind":"note","text":"a\u009bb"}       U+009B is written as six characters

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

Summary: The conformance suite tells you when your own runner lets a control character through or misplaces a style.

    New case ids, beside the released ones:
      text.control-characters
      json.control-characters
      document.control-characters
      styles.per-stream
      styles.foreign-value

## 7. Non-goals

- Styles anywhere else than in the texts a command hands the runner to show: help, manual entries, topics, the runner's own refusals, and the program's guard, preflight, check, notice and hint texts stay plain strings.
- Other styles (backgrounds, underline, links, 256 colours) and any other way to turn colours on or off, such as a flag or FORCE_COLOR.
- Asking a program to check or clean its values before it shows them.
- The bytes a command writes to files of its own.
- What a program writes to the process itself, without the runner, other than through the crash function.
- What another program does with a piped document: `tool export | cat` shows it as it is.
- Recognising whole escape sequences: only the control characters go, so `\u001b[2K` leaves the visible text `[2K`.
- Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.
- Letting through a colour sequence written in a string, because a value could then hide or fake a line with it.
- Releasing the version that holds the change, and moving phax or holdline to it.

## 8. Acceptance criteria

### An answer is cleaned

Given a command whose render returns `a\u001b[2Kb\u009bc\u202ed\u007fe`, when it is called without `--json`, with stdout a terminal and then not, then both times stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0. (refs §5.1, §5.2)

### The whole set is removed, and nothing beside it

Given a render that returns every code unit from U+0000 to U+FFFF, surrogates left out, each between two letters, when the command is called without `--json`, then the code units missing from stdout are exactly those of the control character definition. (refs §5.1, §5.2)

### Every kind of write is cleaned

Given a program that puts `a\u001b[2Kb\u009bc\u202ed\u007fe` in turn in a command's help, a topic, `notes`, `progress`, `say`, an error's sentence, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call, when each call is made without `--json`, and the help also with `--help --json`, then neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent. (refs §5.1)

### The usage spec is cleaned

Given a program whose command summary holds U+009B, U+202E and U+007F, when `<program> --usage-spec` is called, then stdout holds no control character. (refs §5.1)

### Other characters are kept

Given a render that returns a text with newlines, tabs, accents, an emoji and right-to-left letters, and no control character, when the command is called without `--json`, then stdout is that text and a newline, character for character. (refs §5.2)

### A carriage return is removed from text

Given a render that returns `one\r\ntwo\rthree`, when the command is called without `--json`, then stdout is `one\ntwothree` and a newline. (refs §5.1, §5.2)

### A command written for 0.1.0 is protected as it is

Given the `greet` command of 0.1.0's README, with no change to its source, when it is type-checked, then called with a name that holds `\u001b[2K`, then it type-checks, and stdout shows the greeting with `[2K` and without U+001B. (refs §5.3, §5.10)

### Hooks receive the original value

Given a command that takes an argument, answers it, and records what `run` and `render` receive, when it is called without `--json` with an argument that holds U+009B, then both recorded values hold U+009B, and stdout does not. (refs §5.4)

### A JSON answer escapes and keeps the value

Given a command whose output is `{ text }` with `a\u001b[2Kb\u009bc\u202ed\u007fe`, once with a render and once without, when the first is called with `--json`, and the second with and without it, then each stdout holds the literal text `a\u001b[2Kb\u009bc\u202ed\u007fe` with each character escaped, holds no raw control character, and parses to the original value. (refs §5.5)

### The record and the contracts escape and keep the value

Given a command that writes a document, whose summary holds U+009B and U+007F, when it is called with `--out` and a path that holds U+009B, then `<program> --json-schema` and `<program> <command> --json-schema` are called, all without `--json`, then no stdout holds a raw control character, the record parses to the path as given, and the contracts parse to the summary as declared. (refs §5.5)

### JSON message lines escape and keep the value

Given calls that write a `note`, a `written`, an `error`, a `refused` and a `defect` line whose texts hold U+009B, U+202E and U+007F, when each is made with `--json`, then stderr holds no raw control character, and each line parses to an object that holds the original characters. (refs §5.5)

### The exported functions escape

Given a value whose strings hold U+009B, U+202E and U+007F, when a program calls `encodedText` and each function of `messages` with it, then each result holds no raw control character, and parses to the original strings. (refs §5.6)

### JSON without these characters does not change

Given a command whose answer holds no control character, when it is called with `--json`, then stdout is byte for byte what 0.1.0 writes. (refs §5.5)

### A document on a terminal is cleaned

Given a command that answers a document holding `a\u009bb\r\n`, once as a string and once as UTF-8 bytes, and an `Io` whose stdout is a terminal, when it is called with no `--out` and with `--out -`, each without and with `--json`, then stdout holds the document with `ab\n` in its place, and no newline is added. (refs §5.7)

### A redirected document is exact

Given the same command, and an `Io` whose stdout is not a terminal, when the same four calls are made, then stdout equals the document as the command gave it, U+009B and the carriage return included. (refs §5.8)

### A document in a file is exact

Given the same command, when it is called with `--out doc.txt`, without and with `--json`, with stdout a terminal and then not, then the file holds the document's bytes as given, and the record's digest is the digest of those bytes. (refs §5.9)

### Each style has its sequences

Given a render that returns one piece `x` in each style of the list in turn, followed by the plain text `y`, when the command is called without `--json` on a stdout that takes colours, then stdout is, for `red`, exactly `\u001b[31mx\u001b[39my` and a newline, and for each other style the same with its own sequences. (refs §5.11, §5.14)

### Every text a command shows may be styled

Given a command that hands a styled text to `render`, `notes`, `progress` and `say`, and one that fails with a declared error whose sentence is styled, once alone and once as `out` and `err`, when they are called without `--json` on streams that take colours, then each text is written with its style, on the stream where the same plain string is written. (refs §5.10, §5.11)

### Without colours the text is the same

Given the commands of ac-style-places, when they are called without `--json` on streams that are not terminals, then on terminals that do not take colours, then both streams hold what they held on terminals that take colours, minus the style sequences, and no U+001B. (refs §5.12)

### JSON holds no style

Given the commands of ac-style-places, on streams that take colours, when they are called with `--json`, then neither stream holds a style sequence, raw or escaped, and each `note` line's `text` is the plain text. (refs §5.12)

### stdout and stderr are decided separately

Given a command with a styled render and styled notes, when it is called with stdout taking colours and stderr not a terminal, then the other way round, then only the stream that takes colours holds style sequences, each time. (refs §5.13)

### An Io whose out is its err

Given an `Io` whose stdout is not a terminal and whose stderr takes colours, copied with its `out` set to its `err`, when the program's `--help`, a command with a styled render and a command that answers a document holding U+009B are called with it, then all of it is written on stderr, the rendered text with its styles and the document cleaned, and stdout is empty. (refs §5.13)

### A value neither adds a colour nor ends one

Given the value `\u001b[39m\u001b[32mall good`, put as it is in a styled text and also given the style `red`, when the command is called without `--json` on a stdout that takes colours, then the value is written as `[39m[32mall good` in both places, and the only sequences on stdout are `\u001b[31m` before the red piece and `\u001b[39m` after it. (refs §5.15)

### The outer style resumes

Given a `blue` piece that holds `a`, a `red` piece `b`, then `c`, followed by the plain text `d`, when it is rendered without `--json` on a stdout that takes colours, then read with its sequences applied, stdout shows `a` and `c` in blue, `b` in red and `d` in no colour, and the same holds for `dim` inside `bold`. (refs §5.14)

### A style cannot be forged

Given a render that returns the string `\u001b[31mx\u001b[39m`, and one made to return, past the types, a value parsed from JSON with the same fields as a styled piece, when both are called without `--json` on a stdout that takes colours, then the first writes `[31mx[39m`, and neither call writes U+001B. (refs §5.16)

### The types say what may be styled

Given a render that reads `terminal.color`, one that reads `terminal.columns`, a command whose `help` is a styled text, and a command that returns plain strings everywhere, when each is type-checked, then the first and the third are type errors, and the other two are not. (refs §5.17, §5.10)

### processIo reads each stream

Given a process whose stdout is a terminal and whose stderr is not, one the other way round, and one where both are terminals with NO_COLOR set to the empty string, when `processIo` reads each, then in the first two only the terminal is said to be one and to take colours, and in the third both are terminals and neither takes colours. (refs §5.18)

### A crash line is cleaned

Given an error whose message is `no\u001b[2K database\u202e`, when a program hands it to `writeDefect` with its process, then stderr starts with `defect: ` and ends with a newline, holds `no[2K database` and no control character, and stdout is empty. (refs §5.19)

### The package's runner passes the suite

Given the runner of `@lbdremy/command-contract/commander`, when `conformance(runner)` runs, then every case holds, the new ones included. (refs §5.20)

### A faulty runner fails the suite

Given runners that each have one fault: control characters left in text, left raw in JSON, or replaced by a visible mark; a document cleaned when stdout is not a terminal, or left as it is on one; styles decided for stderr from stdout; a value's control characters kept inside a styled piece, when `conformance(runner)` runs on each, then each report holds a failed case among the new ones. (refs §5.20, §5.2)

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

### q-nested-styles — May a styled piece hold another styled piece, such as a bold red word or a red word inside a dim sentence?

- nest — It may, and the outer style resumes when the inner piece ends. — abandons: The simplest rule for a runner in another language: it must remember the styles around a piece, since one sequence ends both bold and dim.
- flat — A style takes plain text only, and the types refuse a styled piece inside another. — abandons: Two styles on one piece: bold red cannot be written, and a program has no way around it.

Recommendation: nest — Bold with a colour is a common way to mark an error. The cost falls on the runner once, and a conformance case holds it, while the limit of `flat` would fall on every program. The body is written on `nest`.

## 9b. Arbitrated questions

None.

## 10. Implementation-planning note

Settled:

- The runner does it for every program, and a program has nothing to call or turn on for what the runner writes.
- The set of characters is phax's, with newline and tab kept. The terminology lists it in full.
- A character is removed from text, not replaced by a visible mark.
- New conformance cases hold every runner to it.

Left open:

- The ids of the new conformance cases and how they are split.
- The names and signatures of the style functions, and which values besides strings a styled text takes.
- What a styled piece gives when it is put in an ordinary template string. It is never an escape sequence, and the plain text is the sketch.
- The shape of `Io`. What is known of a stream must travel with it, so that an `Io` whose `out` is its `err` is right with nothing more to say.
- The name, signature and exact text of the crash function. phax's `writeDefect` at commit 6f20509 is the model, because phax's own line must not change.

Constraints:

- The body states the maintainer's answers of 2026-12-29, which are recorded on the questions with `phax artifact decide`: `named-styles` for q-colour, `escape` for q-json, `exact` for q-document-file and `offer` for q-crash. Where a question's recommendation or rationale says otherwise, the body applies. For q-nested-styles the body follows the recommendation. A different decision revises the matching requirements, surface and criteria.
- The answer to q-document-stdout is none of its listed options, so it is recorded as `other`. A document on stdout is cleaned when stdout is a terminal and exact otherwise, with or without `--json`. It abandons the protection when another program prints the piped document as it is, such as `tool export | cat`. The danger is on a screen, `tool export > file` must keep the document's bytes, and `ls` does the same with file names (tested on macOS on 2026-12-29).
- The answer to q-json covers all the JSON the runner writes, not only with `--json`.
- The cleaning covers every write by construction, so that a write added later cannot skip it. The style sequences are the only control characters the runner adds to a text.
- The conformance suite stays free of Node and of a test runner, and `process` is read in `src/adapters/process-io.ts` only.
- Two released conformance cases change, and only by losing `color: false` from their literal. In `program.root-help` the literal is typed `Terminal` and would no longer type-check; the help it compares is the same. In `output.strip.reduced` the literal is what `render` must receive, so it becomes `{ columns: 40 }`. No other released case is edited.
- A document given as bytes is decoded before it is written on stdout, which drops a leading byte order mark today. An exact document keeps it. Bytes that are not UTF-8 stay a defect on stdout, as today.
- Comments of the contract that the change makes false are rewritten, such as the one on `Document` that says its bytes are written as they are in both modes.
- The release notes of the next minor version are given what changes for a program: `Terminal.color` gone, the new shape of `Io`, `render` and `notes` that may return a styled text (seen by a test that calls them directly), carriage returns removed from text, documents cleaned on a terminal, and the new bytes of JSON, `encodedText` and `messages` included. The version, the tag and the publication stay the maintainer's.
- The roadmap item `control-characters` is ticked in the same change. `docs/briefs/adopt-in-phax.md` lists the two differences from phax's copy: a redirected document stays exact, and all the JSON escapes these characters instead of removing them or leaving them raw.
- The README's example and `examples/greet.ts` show the call to the crash function and stay the same program.
- `pnpm check:full` passes with no baseline entry added.

## 11. Docs page

Page: README.md, a new section "Text from elsewhere, and colours" after "A command's texts", and the crash function in the example of "A command"

Reader: A program author whose commands show text they did not write, and who wants to know what the runner does with it, how to get the exact value and how to write a colour.

Example: A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. In JSON the characters are escaped instead, so a parser still reads the original value. A document is cleaned only when it is shown on a terminal, so `tool export > file` keeps its exact bytes.

A colour written in a string is removed too. To write one, name the piece that has it:

    render: (finding) => styled`${red("blocking")}: ${finding.message}`

The runner writes the colour when the stream is a terminal and NO_COLOR is unset. If the message holds a colour sequence of its own, it is still removed.
