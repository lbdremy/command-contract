`manual-entry`: a command declares its manual entry, a text written by hand for the reference, and the usage spec
writes it as the command's `help_md`. The reference generated from the spec then reads as a manual entry, not as the
`--help` text printed again.

## Why

A command has three texts, each written for a different reader at a different moment. Its summary is the line a
list of commands shows. Its help is what `--help` prints to someone at the terminal, in the middle of a task. Its
manual entry is what someone reads in the reference before or after using it, with room for context and for the
reasons behind a behaviour. GNU's coding standards call compiling a manual from the help strings "a fundamental
mistake", because a string written to stand alone reads wrong in a manual.

usage keeps the three apart: `help` for `-h`, `long_help` for `--help`, `help_md` for the generated Markdown. Its
Markdown generator falls back from `help_md` to the long help, then to the help. The library writes no `help_md`
today, so every program's reference is its `--help` text, the case GNU names.

## What exists (read it; do not restate it)

- **The texts a command declares today:** `summary`, `help`, `examples` and `topics`, in
  [`src/contracts/command.ts`](../../src/contracts/command.ts) (`CommandDef`), and a group's `summary`, `help` and
  `examples`.
- **How the spec writes them:** [`src/internal/usage.ts`](../../src/internal/usage.ts): `help` from the summary,
  `long_help` from the help, the topics and the exit codes (`longHelpOf`), one `example` node per example.
- **usage's fields, as usage 7.5.0 renders them** (the version `mise.toml` pins; checked on 2026-12-14 with
  `usage generate md` and `usage generate manpage` on a sample spec):
  - `help_md` on a command or a group is the entry's text, written where the long help would be. Without it, the
    generator falls back to the long help, then to the help.
  - `help_md` on a flag or an argument is its line in the entry's Flags or Arguments list, in place of its help.
  - `before_help_md` is written above the entry's usage line, `after_help_md` after its flags.
  - The man page ignores every `help_md` and prints the long help.
- **What the spec holds today** for a command with a help, an example and labelled exit codes (the library's own
  output):

  ```kdl
  cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" {
      example "site build --out public"
      flag "--out <out>" help="Where to write the pages"
  ```

  Once a command has a `help_md`, the reference no longer shows its long help, so the exit codes list and the topics
  that the long help carries would leave the reference unless the `help_md` carries them too.
- **How a misdeclared definition stops the program:** a topic with no text, for one, stops it before anything runs,
  with the program's `defect` code and a line naming the command (`topicsMisdeclared` in
  [`src/internal/runner/run.ts`](../../src/internal/runner/run.ts)).
- **The conformance suite already checks the usage spec** (`usage.from-definitions` and its neighbours in
  [`src/internal/conformance/cases.ts`](../../src/internal/conformance/cases.ts)), so a case can hold a runner in
  another language to the same `help_md`.

## Settled (do not reopen)

1. **Written by hand, never derived.** The manual entry is its own text. When a command declares none, the spec
   writes no `help_md` and usage falls back as it does today; the library never builds one from the help.
2. **Markdown.** The text is written in Markdown, as usage renders it.
3. **The reference stays generated.** A program's reference is usage's output from the spec, never edited.

## Open questions

- **The field's name on a command:** `manual` (what it is for the reader) or `helpMd` (usage's name).
- **Groups, flags and arguments:** whether they declare a manual text too, since usage reads `help_md` on each.
- **`before_help_md` and `after_help_md`:** whether a command declares them, or whether one text is enough.
- **Topics:** whether a topic's text also belongs in the manual entry, or stays in the long help only.
- **A conformance case:** what a runner in another language must write, so that both write the same spec.

## Out of scope

- The exit codes as usage nodes (`exit-codes-in-the-spec`).
- Pages that explain several commands at once: they are documentation pages, not reference entries.
- Writing the texts of phax's and holdline's commands: each program does it once it depends on the package.
