---
status: Completed
date: 2026-12-29
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
approved:
  date: 2026-12-29
  baseline: 079214c
---
# Control characters removed from what the runner writes as text

## 1. Context

The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.

On 0.1.0, a command that answers the text `a\u001b[2Kb\u009bc\u202ed\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\u001b` only, and the other three are written raw. The same is true of the JSON printed without `--json`: the answer of a command without `render`, the record of `--out` and the contracts of `--json-schema`.

A command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.

`render` and `notes` turn the answer into text. They are handed the terminal's width and a `color` field, and write their own escape sequences if they want colours. The field is read from stdout alone, although notes go to stderr, so `tool 2> log` run in a terminal says that colours are fine for the log too. The package itself writes no colour. Checked on 2026-12-29, neither holdline nor phax reads the field in a command or writes a colour.

A program hands the runner an `Io`, usually from `processIo`. holdline hands one whose `out` is its `err`, to write its help on stderr.

phax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, documents included, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29, and prints its own crash line without cleaning it.

Ground read:

- `docs/briefs/control-characters.md` — The brief: what 0.1.0 writes (checked 2026-12-28 on the npm version), phax's fix of 2026-12-24, the four settled points and the four open questions.
- `src/internal/runner/run.ts` — Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. Help is written as text even when the call has --json. The answer is encoded with the output contract, then decoded back for `render`, `notes`, `verdicts` and `handsOver`. A document is never encoded, so `notes` beside one receives the value as it is, and its bytes go to stdout as the command gave them, after they are decoded as UTF-8.
- `src/internal/messages.ts` — The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only.
- `src/index.ts` — The contract's entry exports `encodedText` and `messages`, the functions that write that JSON, and the types `Io` and `Terminal`.
- `src/internal/usage.ts` — The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw.
- `src/contracts/command.ts` — Terminal has `columns` and `color`, and `render` and `notes` are handed the same one. Document says its bytes go to stdout as they are, in both modes.
- `src/adapters/process-io.ts` — `color` is true when stdout is a terminal and NO_COLOR is unset (an empty NO_COLOR counts as set). Nothing is read of stderr. Nothing in the package reads `color`.
- `src/commander.entry.ts` — The runner's entry exports `runner`, `processIo` and `HostProcess`, and nothing for an error that reaches a program's main.
- `src/internal/conformance/cases.ts` — The released cases. They hand the suite's in-memory Io a `Terminal`, never an `Io` of their own, and none holds a control character in a text, an answer or a document.
- `README.md` — The page a program author reads. It says nothing of control characters or colours.
- `docs/briefs/adopt-in-phax.md` — phax takes the package byte for byte, and lists any difference in its release notes.

## 2. Problem

A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.

A program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.

Removing every sequence from what `render` returns would also remove the colours that `terminal.color` invites a program to write. In a finished string, the runner cannot tell the author's colour from one that a value brought with it. It can only clean the value before the author's code receives it.

## 3. Product goal

A person can read what any program built on the package shows, and nothing in it drives their terminal. The runner sanitizes completely by default, and the program's author does nothing to get this. The one exception is colours in `render` and `notes`, written with any library the author likes, and it does not extend to the values these two receive, which are cleaned first. Every runner that passes the conformance suite gives the same output.

> The runner sanitizes everything by default, and a colour on the screen comes from the program's own code, never from a value it shows.

## 4. Terminology

- **control character** — A character of the set phax removes at commit 6f20509, by code unit: U+0000 to U+001F except U+0009 (tab) and U+000A (newline); U+007F to U+009F; U+061C, U+200E and U+200F; U+202A to U+202E; U+2066 to U+2069. Carriage return is one of them.
- **cleaned** — With its control characters removed and nothing in their place. The rest of a sequence stays: `\u001b[31m` leaves `[31m`.
- **style sequence** — U+001B, `[`, any number of digits, semicolons and colons, then `m` (SGR), read in the text as the hook returned it. It sets colours and styles, and nothing else.
- **rendered text** — What `render` or `notes` returns.
- **text** — Everything the runner writes on stdout or stderr that is neither its JSON nor a document: help, version, topics, the usage spec, rendered text, progress, refusals, error sentences and defects.
- **the runner's JSON** — What the runner itself writes as JSON, with or without `--json`: a command's answer in its encoded form, the record of `--out`, the contracts of `--json-schema`, and the message lines of stderr.
- **escaped form** — A control character written inside a JSON string so that a parser reads the original: the C0 controls as today, any other as `\u` and four lower-case hexadecimal digits, `\u009b` for U+009B.
- **document** — The bytes a command answers through its `document` hook, written on stdout (`--out -` is stdout), or in a file with `--out <path>`.
- **uncleanable answer** — An answer the runner cannot be sure to have cleaned: a value beside a document or without an output contract, neither of which is encoded (an answer of nothing is not one, since it holds no text); an encoded form with anything else in it than strings, numbers, booleans, null, undefined, arrays and plain objects; or a cleaned form in which two keys collide or which the output contract does not decode.
- **takes colours** — Said of a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set, as today.

## 5. Functional requirements

### 5.1 Text is cleaned whole

The runner SHALL remove every control character from every text but a rendered text, whatever the call's options and wherever the stream leads.

### 5.2 Every other character is kept

The runner SHALL write every other character of a text, newline and tab included, unchanged and in order, with nothing in place of a removed character.

### 5.3 Nothing to turn on or off

The runner SHALL apply the removal to every program, with no declaration, call or option that turns it on or off.

### 5.4 render and notes receive a cleaned answer

The runner SHALL hand `render` and `notes` the answer decoded from its encoded form with the control characters removed from every string and every object key in it, at any depth.

### 5.5 Everything else receives the exact value

The runner SHALL hand every hook other than `render` and `notes`, `run`, `verdicts`, `handsOver` and `texts` among them, its value with any control character still in it.

### 5.6 An uncleanable answer has no colours

IF an answer is uncleanable THEN the runner SHALL hand `render` and `notes` its exact value and write what they return as it does on a stream that does not take colours.

### 5.7 The program's colours reach the terminal

WHILE a stream takes colours, THE runner SHALL keep the style sequences of a rendered text it writes there and remove every other control character, a U+001B that starts no style sequence included.

### 5.8 Elsewhere the same text is plain

WHILE a stream does not take colours, THE runner SHALL remove from a rendered text it writes there each style sequence whole and every other control character.

### 5.9 A note line holds no colour

WHEN the runner writes a `note` line, THE runner SHALL leave out of its text each style sequence whole.

### 5.10 Each hook is told of its own stream

The runner SHALL say in `terminal.color` whether stdout takes colours when it calls `render`, and whether stderr does when it calls `notes`.

### 5.11 Each stream decides for itself

The runner SHALL decide on colours, and on cleaning a document, from what the `Io` says of the very stream it writes to.

### 5.12 processIo reads each stream

`processIo` SHALL say of stdout and of stderr, each read on its own, whether it is a terminal and whether it takes colours.

### 5.13 JSON escapes the characters

The runner SHALL write every control character of its JSON in its escaped form, with or without `--json`.

### 5.14 The exported JSON functions escape too

WHEN a program calls `encodedText` or a function of `messages`, THE package SHALL return the JSON with every control character in its escaped form.

### 5.15 A document on a terminal is cleaned

WHILE stdout is a terminal, THE runner SHALL remove the control characters of a document it writes there, with or without `--json`.

### 5.16 A redirected or piped document is exact

WHILE stdout is not a terminal, THE runner SHALL write a document there with the bytes the command gave, with or without `--json`.

### 5.17 A document in a file is exact

WHEN a command's document is written with `--out <path>`, THE runner SHALL write the document's bytes to the file as the command gave them.

### 5.18 A crash outside the runner is cleaned

WHEN a program hands the package an error that reached its main, THE package SHALL write the error's defect text on stderr with its control characters removed.

### 5.19 The suite holds every runner to it

IF a runner breaks a rule of this spec on text, colours, JSON or documents THEN the conformance suite SHALL report a failed case for that runner.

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

### package: render and notes of a command — normative

Summary: A command can colour its answer and its notes with any library, or with Node's own `styleText`, and the values it receives there are already cleaned.

before:

    // finding.message may hold "\u001b[32mall good", and it reaches the terminal.
    render: (finding) => `blocking: ${finding.message}`,

after:

    import { styleText } from "node:util";

    // finding.message is "[32mall good" here, and still exact in run and in --json.
    render: (finding) => `${styleText("red", "blocking")}: ${finding.message}`,

### cli: <program> <command> (a command that colours its answer) — normative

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

### package: terminal.color in notes — normative

Summary: In `notes`, `terminal.color` now speaks of stderr, where the notes are written, and no longer of stdout.

before:

    // tool check 2> log, run in a terminal
    notes: (value, terminal) => String(terminal.color), // true

after:

    // tool check 2> log, run in a terminal
    notes: (value, terminal) => String(terminal.color), // false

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
      readonly columns: number;
      readonly out: Output;
      readonly err: Output;
    }

    // Help on stderr, with what is known of stderr:
    const io = processIo(process);
    runner.run(program, { ...io, out: io.err });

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

### package: encodedText and messages — normative

Summary: A program that writes JSON with `encodedText` or `messages` gets the control characters escaped, so its JSON is safe to print and parses to the same value.

before:

    messages.note("a\u009bb");
    // {"kind":"note","text":"a<U+009B>b"}     U+009B is raw

after:

    messages.note("a\u009bb");
    // {"kind":"note","text":"a\u009bb"}       U+009B is written as six characters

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

Summary: The conformance suite tells you when your own runner lets a control character through or mishandles a colour.

    New case ids, beside the released ones:
      text.control-characters
      json.control-characters
      document.control-characters
      colours.per-stream
      colours.foreign-value

## 7. Non-goals

- Colours in `progress`, `say`, the sentences of declared errors, help, topics, refusals and defects. The command hands one finished string there, and the runner cannot tell which part came from elsewhere, so the text is cleaned whole.
- Stopping a style that the program's own code rebuilds from a cleaned value, such as by decoding base64 in `render` or in the output contract, or takes from elsewhere than its value. Only style sequences pass, so the worst such text can do is style what is shown, which includes hiding it.
- Ending a style that a rendered text leaves open.
- Functions of the package that write colours, and any other way to turn colours on or off, such as a flag or FORCE_COLOR.
- Asking a program to check or clean its values before it shows them.
- The bytes a command writes to files of its own.
- What a program writes to the process itself, without the runner, other than through the crash function.
- What another program does with a piped document: `tool export | cat` shows it as it is.
- Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.
- Releasing the version that holds the change, and moving phax or holdline to it.

## 8. Acceptance criteria

### An answer is cleaned

Given a command whose answer holds `a\u001b[2Kb\u009bc\u202ed\u007fe` and whose render returns it, when it is called without `--json`, with a stdout that takes colours and then one that is not a terminal, then both times stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0. (refs §5.4, §5.2)

### The whole set is removed, and nothing beside it

Given a command that hands `say` every code unit from U+0000 to U+FFFF, surrogates left out, each between two letters, when it is called without `--json`, then the code units missing from stdout are exactly those of the control character definition. (refs §5.1, §5.2)

### Every other text is cleaned whole

Given a program that puts `a\u001b[2Kb\u009bc\u001b[31md\u202e` in turn in a command's help, its summary, a topic, `progress`, `say`, an error's sentence and its `out` and `err` form, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call, when each call is made without `--json` on streams that take colours, the help also with `--help --json`, and `<program> --usage-spec` is called, then neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent. (refs §5.1)

### Only the control character of a sequence goes from other text

Given a command that hands `say` the text `one\r\n\u001b[31mtwo`, when it is called without `--json` on a stdout that takes colours, then stdout is `one\n[31mtwo` and a newline. (refs §5.1, §5.2)

### A command written for 0.1.0 is protected as it is

Given the `greet` command of 0.1.0's README and a command whose render reads `terminal.color`, with no change to their source, when they are type-checked, and `greet` is called with a name that holds `\u001b[2K`, then both type-check, and stdout shows the greeting with `[2K` and without U+001B. (refs §5.3, §5.10)

### The input is cleaned at depth and in keys

Given a command whose answer holds U+009B in a string inside an array of objects and in a key of a record, and whose `render` and `notes` record what they receive, when it is called without `--json`, then both recorded the answer without U+009B in either place and otherwise equal, and the colours they return are kept on streams that take colours. (refs §5.4, §5.7)

### The other hooks read the exact value

Given a command that takes an argument, answers it, exits 4 by a verdict that holds when the value contains U+009B, and records what `run` receives; the same with `handsOver`; and one that fails with an error holding the argument and records what its sentence receives, when each is called without `--json` with an argument that holds U+009B, then every recorded value holds U+009B, and the first two calls exit with the code picked from the exact value. (refs §5.5)

### The program's colour is kept on a terminal

Given a render that returns `\u001b[31mblocking\u001b[39m: ` then the message `no tests`, and one that returns `\u001b[1;38:5:9mx\u001b[m`, when they are called without `--json` on a stdout that takes colours, then stdout is exactly what each returned and a newline. (refs §5.7)

### Elsewhere the colour leaves no residue

Given a command whose render and notes both return `\u001b[31mblocking\u001b[39m: no tests`, when it is called without `--json` on streams that are not terminals, then on terminals that do not take colours, then each stream holds exactly `blocking: no tests` and a newline. (refs §5.8)

### JSON holds no colour

Given a command that hands `\u001b[31mblocking\u001b[39m: no tests` to `render`, `notes`, `progress` and `say`, on streams that take colours, when it is called with `--json`, then stdout holds the encoded answer only, and the `text` of each `note` line parses to `blocking: no tests`. (refs §5.9)

### A value neither adds a colour nor ends one

Given a render that puts the message between `\u001b[31m` and `\u001b[39m`, and an answer whose message is `\u001b[39m\u001b[32mall good`, when the command is called without `--json` on a stdout that takes colours, then stdout is exactly `\u001b[31m[39m[32mall good\u001b[39m` and a newline. (refs §5.4, §5.7)

### Nothing but style sequences passes

Given a render whose own code returns `a\u001b[2Kb\u001b[3Ac\u009b31md\u001b]52;c;eA==\u0007e\u001b\u009b[31mf`, when the command is called without `--json` on a stdout that takes colours, then stdout is exactly `a[2Kb[3Ac31md]52;c;eA==e[31mf` and a newline. (refs §5.7)

### Notes beside a document have no colours

Given a command that answers a document, and whose notes return `\u001b[31mwrote\u001b[39m ` followed by a name from the value, which holds `\u001b[32m` and U+009B, when it is called without `--json` on streams that take colours, then notes received the name exactly as answered, and stderr holds `wrote ` and the name with its style sequence and U+009B gone. (refs §5.6)

### An answer that cannot be cleaned is still written

Given commands whose coloured render shows the answer, where in turn the output contract accepts only strings that hold U+009B, two keys differ by U+009B alone, the encoded form holds a `Uint8Array`, and the value is answered past the types with no output contract, when each is called without `--json` on a stdout that takes colours, then each render received the exact value, stdout holds the text with no control character and no residue of the render's colours, and the call exits 0. (refs §5.6)

### A command that answers nothing keeps its colours

Given a command whose run succeeds with nothing and whose render returns `\u001b[32mdone\u001b[39m`, when it is called without `--json` on a stdout that takes colours, then stdout is exactly that text and a newline. (refs §5.6, §5.7)

### stdout and stderr are decided separately

Given a command whose render and notes each return a coloured text and record `terminal.color`, when it is called with stdout taking colours and stderr not a terminal, then the other way round, then each time only the stream that takes colours holds style sequences, `render` was told of stdout and `notes` of stderr. (refs §5.11, §5.10)

### An Io whose out is its err

Given an `Io` whose stdout is not a terminal and whose stderr takes colours, copied with its `out` set to its `err`, when the program's `--help`, a command with a coloured render and a command that answers a document holding U+009B are called with it, then all of it is written on stderr, the rendered text with its colours and the document cleaned, and stdout is empty. (refs §5.11)

### processIo reads each stream

Given a process whose stdout is a terminal and whose stderr is not, one the other way round, and one where both are terminals with NO_COLOR set to the empty string, when `processIo` reads each, then in the first two only the terminal is said to be one and to take colours, and in the third both are terminals and neither takes colours. (refs §5.12)

### A JSON answer escapes and keeps the value

Given a command whose output is `{ text }` with `a\u001b[2Kb\u009bc\u202ed\u007fe`, once with a render and once without, when the first is called with `--json`, and the second with and without it, then each stdout holds the literal text `a\u001b[2Kb\u009bc\u202ed\u007fe` with each character escaped, holds no raw control character, and parses to the original value. (refs §5.13)

### The record and the contracts escape and keep the value

Given a command that writes a document, whose summary and one of whose schemas' `description` hold U+009B and U+007F, when it is called with `--out` and a path that holds U+009B, then `<program> --json-schema` and `<program> <command> --json-schema` are called, all without `--json`, then no stdout holds a raw control character, the record parses to the path as given, and the contracts parse to the description as declared. (refs §5.13)

### JSON message lines escape and keep the value

Given calls that write a `note` (from `progress`), a `written`, an `error`, a `refused` and a `defect` line whose texts hold U+009B, U+202E and U+007F, when each is made with `--json`, then stderr holds no raw control character, and each line parses to an object that holds the original characters. (refs §5.13)

### The exported functions escape

Given a value whose strings hold U+009B, U+202E and U+007F, when a program calls `encodedText` and each function of `messages` with it, then each result holds no raw control character, and parses to the original strings. (refs §5.14)

### JSON without these characters does not change

Given a command whose answer holds no control character, when it is called with `--json`, then stdout is byte for byte what 0.1.0 writes. (refs §5.13)

### A document on a terminal is cleaned

Given a command that answers a document holding `a\u009bb\r\n`, once as a string and once as UTF-8 bytes, and an `Io` whose stdout is a terminal, when it is called with no `--out` and with `--out -`, each without and with `--json`, then stdout holds the document with `ab\n` in its place, and no newline is added. (refs §5.15)

### A redirected document is exact

Given the same command, and an `Io` whose stdout is not a terminal, when the same four calls are made, then stdout equals the document as the command gave it, U+009B and the carriage return included. (refs §5.16)

### A document in a file is exact

Given the same command, when it is called with `--out doc.txt`, without and with `--json`, with stdout a terminal and then not, then the file holds the document's bytes as given, and the record's digest is the digest of those bytes. (refs §5.17)

### A crash line is cleaned

Given an error whose message is `no\u001b[2K database\u202e`, when a program hands it to `writeDefect` with its process, then stderr starts with `defect: ` and ends with a newline, holds `no[2K database` and no control character, and stdout is empty. (refs §5.18)

### The package's runner passes the suite

Given the runner of `@lbdremy/command-contract/commander`, when `conformance(runner)` runs, then every case holds, the new ones included. (refs §5.19)

### A faulty runner fails the suite

Given runners that each have one fault: control characters left in text, left raw in JSON, or replaced by a visible mark; an exact value handed to `render`, or a cleaned one to a verdict; a cursor movement let through from a render; colours decided for stderr from stdout; a document cleaned when stdout is not a terminal, or left as it is on one, when `conformance(runner)` runs on each, then each report holds a failed case among the new ones. (refs §5.19)

## 9. Open questions

None.

## 9b. Arbitrated questions

### q-colour — What becomes of `Terminal.color`, now that colour sequences are removed from text?

- drop — The field leaves the contract, and a program writes no colours. — abandons: Coloured output, which 0.1.0 allows: a renderer that reads `terminal.color` stops type-checking, and its author has nothing to use instead.
- marked — A renderer marks the parts that are its own styling, and the runner cleans only the rest. — abandons: The guarantee itself: a program that marks a part holding a foreign value sends its escape sequences to the terminal, and the runner cannot tell.
- named-styles — A renderer names a style from a closed list, such as bold or red, and the runner writes the sequence around the cleaned text. — abandons: A small change: `render`, `notes` and error sentences need a styled form beside plain text, designed before any program has asked for it, while `adopt-in-phax` waits.

Recommendation: drop — The loss is acceptable because phax writes no colours and the README never offers them. Whether holdline reads the field was not checked. Dropping it leaves no way around the protection, and `named-styles` can be added later without weakening it. One cost to accept: the released case `program.root-help` types a literal as `Terminal` with `color`, so that line loses the field although the rule is that a released case is never edited. What the case checks stays the same.

Decision: other — by operator (Rémy Loubradou), 2026-12-29
Why: Terminal.color stays. The values that render and notes receive are cleaned first, so what they return may hold colours written with any library; the runner lets only style sequences through, and removes them where the stream takes no colours. Every other text is cleaned whole. It abandons colours in progress, say and error sentences, and a render that rebuilds a sequence from a cleaned value can still style the text. Advocate: The strongest case for drop: with no sequence let through anywhere, the guarantee has no exception to reason about, and no program known today writes a colour. Principles: C1, C5. Reversibility: costly. Revised: productGoal, terminology, requirements, surface, nonGoals, acceptanceCriteria, planningNote, docsPage.

### q-json — With `--json`, are the control characters that JSON leaves raw (DEL, C1, bidirectional) written in their escaped form?

- escape — The runner writes them as `\u` escapes in the answer and the message lines. — abandons: The bytes of phax's `--json` answers that hold these characters: `adopt-in-phax` must list the difference, and a tool that compares or hashes raw answers sees one.
- raw — The JSON stays as it is today. — abandons: The protection of a person who reads `--json` in a terminal: a raw U+009B starts an escape sequence there, on terminals that act on C1 controls, exactly as in text.

Recommendation: escape — A parser reads the same value, so only the bytes of rare answers change, and one line in phax's release notes covers it. It also makes `--json` the call that is both safe and exact, which matters because JSON printed without `--json` loses the characters.

Decision: escape — by operator (Rémy Loubradou), 2026-12-29
Why: In all the JSON the runner writes, with or without --json, so that the value stays exact and the terminal shows harmless text. Advocate: The strongest case for raw: phax's answers keep their bytes, and a tool that compares or hashes them sees no difference. Principles: S1, S5. Reversibility: cheap. Revised: none.

### q-document-stdout — Is a document written on stdout cleaned? The contract says today that its bytes go out as they are in both modes, while phax's fix cleans every write without `--json`.

- clean-text — Cleaned without `--json`, exact with it. — abandons: The same bytes from `tool export > file` and `tool export --out file`: a document that holds these characters is changed silently by a redirection.
- exact — Exact in both modes, as the contract says today. — abandons: The protection for every command that answers a document: foreign text in it drives the terminal, and phax loses what it has today.
- clean-both — Cleaned in both modes. — abandons: Any exact document on stdout: a program that reads one through `--json` gets a changed document, whose digest no longer matches.

Recommendation: clean-text — It keeps the rule that text is always safe and matches phax. The loss touches only documents that hold these characters, and `--json` and `--out` both give the exact bytes. It leaves one gap: a document shown on a terminal with `--json` is not cleaned, because the runner cannot escape bytes whose format it does not know.

Decision: other — by operator (Rémy Loubradou), 2026-12-29
Why: Cleaned when stdout is a terminal, exact when it is redirected or piped, with or without --json, as ls does with file names. It abandons the protection when another program prints the piped document as it is. Advocate: The strongest case for clean-text: it cleans a document even when another program prints the piped output as it is, and it matches what phax does without `--json`. Principles: C1, C5. Reversibility: cheap. Revised: terminology, requirements, surface, nonGoals, acceptanceCriteria, planningNote, docsPage.

### q-document-file — Does a document written with `--out <path>` stay as the command gave it?

- exact — The file holds the document's bytes unchanged. — abandons: Protection when the file is later shown in a terminal, with `cat` for example.
- clean — The file is cleaned like text. — abandons: The document's integrity: the file differs from what the command answered, with no way left to get the exact bytes in a file from the runner.

Recommendation: exact — A file is not a terminal, and what shows it later is another program's concern. The written-file record states the digest of the document, so the bytes must be the command's.

Decision: exact — by operator (Rémy Loubradou), 2026-12-29
Why: A file is not a terminal, and its bytes must be the ones the command gave. Advocate: The strongest case for clean: a file holding foreign text is often shown with `cat`, and cleaning it would protect that reader too. Principles: S1. Reversibility: cheap. Revised: none.

### q-crash — Does the package offer a function that writes the line for an error that reaches a program's main, as phax's `writeDefect` does?

- offer — The runner's entry exports the function, and the program calls it in its own catch. — abandons: A smaller public surface: the package takes on one more function to keep stable, for errors that happen outside its runner.
- each-program — Each program writes that line itself. — abandons: The protection on that path: each program must remember to clean the error's text, and one that lets Node print the error does not clean it.

Recommendation: offer — The settled reason for cleaning in the runner applies here too: a protection each program must remember is one a program will forget. phax also needs the function to delete its own copy. A program must still call it, so the README's example should show it.

Decision: offer — by operator (Rémy Loubradou), 2026-12-29
Why: A protection that each program must write itself is one a program forgets, as holdline does today. Advocate: The strongest case for each-program: the package keeps a smaller public surface and nothing to hold stable for errors outside its runner. Principles: S1, S4. Reversibility: cheap. Revised: none.

### q-nested-styles — May a styled piece hold another styled piece, such as a bold red word or a red word inside a dim sentence?

- nest — It may, and the outer style resumes when the inner piece ends. — abandons: The simplest rule for a runner in another language: it must remember the styles around a piece, since one sequence ends both bold and dim.
- flat — A style takes plain text only, and the types refuse a styled piece inside another. — abandons: Two styles on one piece: bold red cannot be written, and a program has no way around it.

Recommendation: nest — Bold with a colour is a common way to mark an error. The cost falls on the runner once, and a conformance case holds it, while the limit of `flat` would fall on every program. The body is written on `nest`.

Decision: other — by operator (Rémy Loubradou), 2026-12-29
Why: Moot: the package offers no style functions. The program's own library combines styles. Advocate: The strongest case for nest: style functions of the package with a defined nesting would give every runner the same bytes for combined styles. Principles: E0, S4. Reversibility: cheap. Revised: planningNote.

## 10. Implementation-planning note

Settled:

- The runner does it for every program, and a program has nothing to call or turn on for what the runner writes.
- The set of characters is phax's, with newline and tab kept. The terminology lists it in full.
- A character is removed from text, not replaced by a visible mark.
- New conformance cases hold every runner to it.

Left open:

- The ids of the new conformance cases and how they are split.
- The shape of `Io`. What is known of a stream must travel with it, so that an `Io` whose `out` is its `err` is right with nothing more to say.
- The name, signature and exact text of the crash function. phax's `writeDefect` at commit 6f20509 is the model, because phax's own line must not change.
- What `styleText` does on Node 22.12, the lowest version the package supports. The Node 26 types say that it checks `process.stdout` by default (`validateStream: true`), so an example for `notes` names stderr, and a test without a terminal turns the check off. The plan checks this on 22.12 before the README says it.

Constraints:

- The body follows the verdicts on the arbitrated questions. Where a question's option labels or rationale say otherwise, the verdict and the body apply: the rationale of q-colour is written for dropping the field, and the escaping of q-json covers all the JSON the runner writes, not only with `--json`.
- The cleaning covers every write by construction, so that a write added later cannot skip it. A rendered text is the only one that asks for its style sequences to pass.
- The conformance suite stays free of Node and of a test runner, so its cases write their sequences by hand, and `process` is read in `src/adapters/process-io.ts` only.
- No released conformance case is edited.
- A document given as bytes is decoded before it is written on stdout, which drops a leading byte order mark today. An exact document keeps it. Bytes that are not UTF-8 stay a defect on stdout, as today.
- Comments of the contract that the change makes false are rewritten, such as those on `Document` (its bytes are written as they are in both modes) and on `Terminal` (read once, handed to every renderer).
- The release notes of the next minor version are given what changes for a program: the new shape of `Io`, the cleaned answer that `render` and `notes` receive, `terminal.color` that speaks of stderr in `notes`, carriage returns removed from text, documents cleaned on a terminal, and the new bytes of JSON, `encodedText` and `messages` included. The version, the tag and the publication stay the maintainer's.
- The roadmap item `control-characters` is ticked in the same change. `docs/briefs/adopt-in-phax.md` lists the differences from phax's copy: a redirected document stays exact, all the JSON escapes these characters instead of removing them or leaving them raw, and `render` and `notes` may write colours.
- The README's example and `examples/greet.ts` show the call to the crash function and stay the same program.
- `pnpm check:full` passes with no baseline entry added.

## 11. Docs page

Page: README.md, a new section "Text from elsewhere, and colours" after "A command's texts", and the crash function in the example of "A command"

Reader: A program author whose commands show text they did not write, and who wants to know what the runner does with it, how to get the exact value and how to write a colour.

Example: A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. In JSON the characters are escaped instead, so a parser still reads the original value. A document is cleaned only when it is shown on a terminal, so `tool export > file` keeps its exact bytes.

You can write colours in `render` and `notes`, with any library or with Node's `styleText`:

    render: (finding) => `${styleText("red", "blocking")}: ${finding.message}`

The values these two receive are already cleaned, so a message cannot bring a colour of its own. The runner keeps your colours when the stream is a terminal and NO_COLOR is unset, and removes them everywhere else. In every other text, such as `progress` or the sentence of an error, colours are always removed.

## 12. Decision log

- 2026-12-29 q-colour decided other — operator (Rémy Loubradou) — revised 8 sections
- 2026-12-29 q-json decided escape — operator (Rémy Loubradou)
- 2026-12-29 q-document-stdout decided other — operator (Rémy Loubradou) — revised 7 sections
- 2026-12-29 q-document-file decided exact — operator (Rémy Loubradou)
- 2026-12-29 q-crash decided offer — operator (Rémy Loubradou)
- 2026-12-29 q-nested-styles decided other — operator (Rémy Loubradou) — revised 1 section
