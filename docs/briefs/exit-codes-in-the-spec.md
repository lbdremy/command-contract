`exit-codes-in-the-spec`: the exit codes a command declares are written in the usage spec as `exit_code` nodes, which
usage renders as the entry's Exit Status table, instead of a Markdown list inside the long help.

## Why

A program that labels its codes (`exitLabels`) gets an `Exit codes:` block at the end of each command's `--help`,
and the same codes as a Markdown list at the end of the command's `long_help` in the spec. usage has a node for this:
`exit_code <code> "<meaning>"` under a command. Its Markdown generator renders the nodes as an Exit Status table in
the entry, as a manual page has one, and its JSON gives them to tools as `exit_codes`. Written as nodes, the codes
are data a reader of the spec can use, not prose inside a text.

## What exists (read it; do not restate it)

- **The codes and their labels:** `declaredCodes` and `exitCodesOf` in [`src/internal/shapes.ts`](../../src/internal/shapes.ts):
  0, then every code of the command's `exits` and `verdicts`, each with the program's label.
- **The help:** the `Exit codes:` block of [`src/adapters/commander.ts`](../../src/adapters/commander.ts)
  (`exitCodesBlock`).
- **The spec:** the Markdown list `exitCodesText` adds to the long help in
  [`src/internal/usage.ts`](../../src/internal/usage.ts).
- **usage:** 7.5.0 reads `exit_code 0 "the site was built"` under a command, two arguments, and renders a
  `### Exit Status` table with a Code and a Meaning column.
- **What usage 7.5.0 does with them** (checked on 2026-12-14 with `usage generate md`, `manpage` and `json` on a
  sample spec):
  - A command whose text carries the `Exit codes:` list and which has `exit_code` nodes shows its codes twice in the
    reference: the list in the entry's text, then the table.
  - `exit_code` nodes at the root of the spec give the reference an `## Exit Status` table of its own, and usage
    copies them into every command's table, before the command's own codes and without sorting them: a command
    with 0 and 3 under a root with 2 and 70 shows 2, 70, 0, 3. `usage generate json` keeps them apart: the root's
    `exit_codes` and each command's.
  - The man page writes the root's codes as an `EXIT STATUS` section, and under each command an `Exit status:`
    list from its nodes, the root's codes first, as in the Markdown tables (checked again on 2026-12-14: the codes
    of a command with no `Exit codes:` text are there).
- **Since `manual-entry`** (merged on 2026-12-14), the `Exit codes:` list is in two properties of a command's node:
  its `long_help`, and its `help_md` when it declares a manual entry, after the entry and before the topics, both
  built from one source.

## Settled (do not reopen)

1. **`--help` keeps its block.** A person at the terminal reads the codes there; only the spec changes.
2. **One source.** The nodes, the help's block and any other place read the codes from `exitCodesOf`.

## Open questions

- **The long help:** whether the list leaves it once the nodes carry the codes, or stays for tools that read only
  `long_help`.
- **A program that labels no code:** whether its commands still get nodes, and what their meaning would be.
- **The program's own codes:** `refused` and `defect`, which every command can answer, written under each command or
  once at the root.

## Out of scope

- The manual entry's text (`manual-entry`).
- The variables a command reads: already written as `env` nodes.
