The maintainer has answered the five open questions in chat (2026-12-29). Revise the whole spec so that its body states
these answers: context, goal, terminology, requirements, surface, non-goals, criteria, planning note and docs page.
Keep the five questions in the open questions, with their ids, because the answers are recorded with
`phax artifact decide` afterwards. In each, make the recommendation the option chosen below, with its rationale.

The rule behind every answer: the runner sanitizes completely by default. Anything more is an explicit exception that
the program's own author writes, and an exception never applies to text that came from elsewhere. Colours are the first
and only exception. State this rule in the product goal.

1. q-colour: `named-styles`. The package offers colours in this change.
   - A command says which piece of its text has which style, from a short closed list: a few colours, bold and dim. The
     runner writes the escape sequences. Nothing in the list moves the cursor or erases anything.
   - Using a style is the opt-in. There is no other switch, and a command that uses none writes plain text as today.
   - A styled piece is told apart from an ordinary string by its kind, not by looking for sequences in a string. A
     control character inside a value is removed even when the value is itself styled or put in a styled text, so a
     value can neither add a colour nor end one.
   - A style ends with its piece and does not leak into what follows.
   - The texts that a command hands the runner to show may be styled: `render`, `notes`, `progress`, `say` and the
     sentence of a declared error, including its form with `out` and `err`. A plain string stays accepted in each, so a
     command written for 0.1.0 that does not read `terminal.color` still type-checks. Help, manual entries, topics and
     the runner's own refusals carry no styles: a non-goal of this change.
   - The runner writes styles on a stream only when that stream is a terminal, NO_COLOR is unset as `processIo` reads
     it today, and the call has no `--json`. stdout and stderr are decided separately. Today `color` is read from stdout
     alone, so `tool 2> log` run in a terminal would put sequences in the log. When styles are not written, the same
     text is written without them, and the text in JSON lines never holds one.
   - `Terminal.color` leaves what a renderer is handed, because a program no longer has anything to decide with it.
     Checked on 2026-12-29: neither holdline nor phax reads the field in a command or writes a colour.
   - Show the surface as a real program would write it and as it prints: with colours, piped, with NO_COLOR, with
     `--json`, and with a foreign value that holds a colour sequence. Suggested shape, names indicative:
     render: (finding) => styled`${red("blocking")}: ${finding.message}`
   - Show the change to `Io` too, if it changes: a runner has to learn for each stream whether it is a terminal and
     whether it takes colours. A program may hand the runner an Io whose `out` is its `err`, as holdline does to write
     its help on stderr, and that must keep working.
2. q-json: `escape`, and in ALL the JSON the runner writes, not only with `--json`: the answer of a command without
   `render`, the record of `--out`, and the contracts of `--json-schema` too. The character is written in its escaped
   form there, so the value stays exact with or without `--json`. This replaces the non-goal that says the exact value is
   lost in JSON printed without `--json`, and the part of the terminology that calls that JSON text. `encodedText` and
   `messages` are exported by the package: say what a program that calls them gets.
3. q-document-stdout: a new option, `screen`, which the draft does not have. A document on stdout is cleaned when stdout
   is a terminal, with or without `--json`, and is exact otherwise (redirected to a file, or piped), with or without
   `--json`. `--out -` is stdout. What it abandons: the protection when another program prints the piped document as it
   is, such as `tool export | cat`. Why: `ls` does the same with file names (tested on macOS on 2026-12-29: `?` on a
   terminal, the exact bytes in a pipe), the danger is on a screen, and `tool export > file` must keep the document's
   bytes, carriage returns included. This rule is for documents only: ordinary text is cleaned wherever it goes. It
   differs from phax's copy, which also cleans a redirected document, so `adopt-in-phax` lists it.
4. q-document-file: `exact`.
5. q-crash: `offer`. holdline prints that line itself today without cleaning it, and phax has its own function. The
   README's example shows the call.

Facts the draft lacked:
- The exact set at phax's commit 6f20509, by code unit: U+0000 to U+001F except U+0009 and U+000A; U+007F to U+009F;
  U+061C, U+200E, U+200F; U+202A to U+202E; U+2066 to U+2069. Put it in the terminology and drop it from what is left open.
- Two released conformance cases hold a literal with `color`, not one: near lines 3114 and 4779 of
  `src/internal/conformance/cases.ts`. Read both, and say what changes in them.

Keep it as short as it can be while each behaviour stays testable.
