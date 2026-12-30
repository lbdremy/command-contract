`adopt-in-phax`: phax depends on `@lbdremy/command-contract` and deletes its command library, its command line
unchanged.

**Status:** not taken. The maintainer set it aside on 2026-12-29, and phax keeps its own command library.

## Why

phax is where the library was written. While phax keeps its own, a change has to be made in two places, and the two
drift. Once phax depends on the package, the package is the library's one home.

## What exists (read it; do not restate it)

- **phax's library:** [`src/cli/commandLibrary/`](https://github.com/lbdremy/phax/tree/016451ca2cd60b975d7831dc974cc600432ced64/src/cli/commandLibrary)
  at `016451c`, with the refusal model in
  [`src/schemas/refusal/`](https://github.com/lbdremy/phax/tree/016451ca2cd60b975d7831dc974cc600432ced64/src/schemas/refusal),
  its unit tests under `tests/unit/commandLibrary/` and its property helpers under `tests/helpers/property/`.
- **What the package has that phax has not:** repeatable flags, the refusal model folded into the library, and
  `processIo` typed by what it reads of the process. Its conformance cases are phax's, under the same ids.
- **What phax keeps:** its commands, its program, `phax.usage.kdl` and its reference, generated from the spec.

## Settled (do not reopen)

1. **The command line does not change.** Every answer phax gives stays byte for byte; a difference the package
   brings is listed in phax's release notes.
2. **No change of behaviour lands in phax's copy meanwhile**, except the two below. It goes to the package, then phax
   takes the version. Both exceptions must be in the package before phax takes it:
   - the control characters removed from text, which phax has done since 2026-12-24. The package now holds this
     exception, `control-characters`;
   - the next steps, which phax builds first by the maintainer's decision of 2026-12-28 (`next-steps` in the roadmap).
3. **The spec lives in phax,** where the change is made.

## Where the package differs from phax's copy

phax's release notes list these differences when phax takes the package:

- A document that is redirected or piped keeps its exact bytes, while phax's copy cleans it. The package cleans a
  document only when stdout is a terminal.
- All the JSON that the runner writes escapes the control characters. phax's copy removes them from some of it and
  leaves them raw in the rest.
- `render` and `notes` may write colours, around values that are cleaned before they receive them.

## Open questions

- **The refusal model:** phax's other formats read it from `src/schemas/refusal/`; whether they import it from the
  package or keep a copy.
- **phax's tests of the library:** which move to the package and which stay, as tests of phax's program.
- **The order with holdline:** after `adopt-in-holdline`, so that the package has been used once, or at the same
  version.

## Out of scope

- holdline (`adopt-in-holdline`).
- Writing phax's manual entries: once the package offers them.
