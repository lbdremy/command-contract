`adopt-in-holdline`: holdline depends on `@lbdremy/command-contract` and deletes its copy of the library, its
command line unchanged.

## Why

holdline carries the library in `src/commands/`, a copy of phax's taken on 2026-12-02. Every change since has to be
made there by hand. The package was started from that copy, so holdline is the closest program to switch.

## What exists (read it; do not restate it)

- **holdline's copy:** [`src/commands/`](https://github.com/lbdremy/holdline/tree/bbe4ffbe9770923d8f8b916c0254a83fb4bf1bb2/src/commands)
  at `bbe4ffb`: `contract/`, `commander/`, `refusal/` and `testing/`, held to holdline's checks.
- **What the package adds to that copy:** help topics and exit codes in a command's help, the variables a command
  reads as usage `env` nodes, a lone `-` read as an argument (all from phax after the copy was taken), and
  `processIo` typed by what it reads of the process.
- **What the package moved:** its layout, by scope (`src/contracts/`, `src/internal/`, `src/adapters/`), the three
  entries of [`package.json`](../../package.json), and `OPTION_HELP` into the contracts.

## Settled (do not reopen)

1. **The command line does not change.** Every answer holdline gives stays byte for byte, except where the package's
   later features change it on purpose; those are listed in holdline's release notes.
2. **The conformance suite runs from the package.** holdline keeps no copy of the cases.
3. **The spec lives in holdline,** where the change is made.

## Open questions

- **A command variable with no description:** the package stops a program whose command reads one; whether every
  variable of holdline's commands has a description.
- **holdline's own boundaries:** its `commands` scope and the rules that keep the copy apart, which go with it.
- **The version:** the package at 0.1.0, or a later version with the manual entry.

## Out of scope

- phax (`adopt-in-phax`).
- Writing holdline's manual entries: once the package offers them.
