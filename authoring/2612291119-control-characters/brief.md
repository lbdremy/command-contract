`control-characters`: the runner removes the characters that a terminal acts on from everything it writes as text, so
that a value a program shows cannot drive the terminal of the person who reads it.

## Why

A command often shows text that its author did not write, such as the message of a commit, the name of a file or the
answer of an AI agent. That text can hold escape sequences. When a program prints them as they are, the terminal obeys
them: they can erase a line that was already written, recolour a warning so that nobody sees it, or write to the
clipboard on the terminals that allow it. Bidirectional controls do not move the cursor, but they can show a command in
another order than the one it runs in.

phax found this in its own security review and fixed it on 2026-12-24, in the copy of the library that it still keeps.
The package was taken out of phax on 2026-12-11, so it does not have the fix. A program that uses 0.1.0 is not
protected, and phax would lose its protection if it moved to the package as it is.

## What exists (read it; do not restate it)

- **What 0.1.0 does**, checked on 2026-12-28 on the version published to npm. A command answers the text
  `a\u001b[2Kb\u009bc‮d\u007fe`, and another one fails with it. Without `--json`, all four control characters
  reach stdout and stderr unchanged. With `--json`, JSON's own escaping covers `\u001b` only, and the other three are
  written as they are.
- **phax's fix:** commit
  [`6f20509`](https://github.com/lbdremy/phax/commit/6f20509510f7acd6f3b82d29233a721d92b70eef). The set of characters
  and the function are in
  [`src/domain/text/controlCharacters.ts`](https://github.com/lbdremy/phax/blob/6f20509510f7acd6f3b82d29233a721d92b70eef/src/domain/text/controlCharacters.ts):
  the C0 controls except newline and tab, DEL, the C1 controls and the bidirectional controls. `strippedIo` in the
  runner applies it to every write without `--json`, and `writeDefect` to the line that a crash leaves on stderr. Its
  tests are in `tests/unit/text/controlCharacters.test.ts`.
- **Where the package writes:** `out` and `err` of the `Io` that
  [`src/internal/runner/run.ts`](../../src/internal/runner/run.ts) is given. Help, refusals, notes, notices and answers
  all go through them.
- **What a renderer is told of the terminal:** `Terminal` in
  [`src/contracts/command.ts`](../../src/contracts/command.ts) has a `color` field, so a program may expect to write
  colours itself. Colours are escape sequences too, and phax's fix removes them. phax writes none.

## Settled (do not reopen)

1. **The runner does it, for every program.** A program has nothing to call and nothing to turn on, because a protection
   that each command must remember is one that a command will forget.
2. **The same set of characters as phax**, newline and tab kept, so that phax's text does not change when it takes the
   package.
3. **A character is removed, not replaced** by a visible mark, as phax does.
4. **A new conformance case holds every runner to it.** A runner written another way, or in another language, must give
   the same text.

## Open questions

- **A program that writes its own colours.** Removing every escape sequence makes `Terminal.color` useless. Either the
  package drops that field and a program has no colours, or a renderer says which parts are its own styling and the
  runner cleans only the rest. The first is simpler and leaves no way around the protection, but it takes away something
  that 0.1.0 offers. Letting colour sequences through is not an answer, because a value could then hide or fake a line
  with them.
- **`--json`.** phax leaves it unchanged, so DEL, the C1 controls and the bidirectional controls stay raw in the
  answer. Writing them as `\u` escapes would protect a person who reads the JSON in a terminal, and a parser would read
  the same value. It would change the bytes of phax's answers, which `adopt-in-phax` must then list.
- **A document written with `--out`:** whether it stays as the command gave it. It is a file and not a terminal, so the
  proposal is to leave it alone.
- **A crash outside the runner.** phax has `writeDefect` for an error that reaches its `main`. Say whether the package
  offers the same function, or whether each program writes that line itself.

## Order

Before `adopt-in-phax`, which would otherwise lose the protection. holdline has run on 0.1.0 since 2026-12-29, so it is
not protected until it takes the version that holds this change.

## Out of scope

- Asking a program to check its values before it shows them.
- The bytes a command writes to files of its own.
