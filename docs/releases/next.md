# command-contract, the next version

This version protects the person who reads your program. A command often shows text that its author did not write, and
that text can hold control characters, which a terminal acts on. The runner now removes them from everything it writes
as text. You have nothing to turn on, but some of what your program receives and writes changes.

## What changes, and what to do

- **`Io` has a new shape.** `out` and `err` are now each an `Output`, with `write`, `isTerminal` and `color`, and
  `columns` replaces `terminal`. If you use `processIo`, you have nothing to do. If you build an `Io` yourself, give
  each stream its three fields. To write on stderr what goes to stdout, pass `{ ...io, out: io.err }`.
- **`render` and `notes` receive a cleaned answer.** The control characters are removed from every string and key of
  the value they receive. `run`, `verdicts`, `handsOver`, `texts` and `--json` keep the exact value. When the runner
  cannot clean an answer, such as the value beside a document or one that holds a `Uint8Array`, the two functions
  receive the exact value and their colours are removed. Dates are no obstacle.
- **You can write colours in `render` and `notes`.** The runner keeps them when the stream is a terminal and NO_COLOR
  is unset, and removes them whole elsewhere.
- **Take the colours out of your other texts.** In `progress`, `say`, the sentences of `texts` and the help, the
  runner removes only the control character that starts a colour, so a red `x` now shows as `[31mx[39m`. If your
  program colours one of these texts, write it plain.
- **`terminal.color` speaks of stderr in `notes`.** It still speaks of stdout in `render`. If your `notes` used it to
  learn about stdout, change that.
- **Carriage returns are removed from text.** They are control characters, so a line that ended with `\r\n` now ends
  with `\n`. Newlines and tabs are kept.
- **Documents are cleaned on a terminal.** A document shown on a terminal loses its control characters, with or without
  `--json`. A redirected or piped document keeps its exact bytes, a leading byte order mark included, and so does the
  file that `--out` writes.
- **The JSON has new bytes.** Every control character is written in its escaped form, so a parser reads the same
  value. This holds for all the JSON of the runner, and for what `encodedText` and `messages` return. A tool that
  compares or hashes raw output can see a difference.
- **`writeDefect` reports an error that escaped the runner.** It is in `@lbdremy/command-contract/commander`. Call it
  in a `catch` around `runner.run`, then set your exit code, as
  [the example in the README](https://github.com/lbdremy/command-contract#a-command) does.

The README says more in
[Text from elsewhere, and colours](https://github.com/lbdremy/command-contract#text-from-elsewhere-and-colours).

## If you write a runner

The conformance suite has five new cases, which your runner has to pass:

- `text.control-characters`
- `json.control-characters`
- `document.control-characters`
- `colours.per-stream`
- `colours.foreign-value`
