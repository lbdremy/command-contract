## What was delivered

- README.md has a new section 'Text from elsewhere, and colours' after 'A command's texts', and its example, like examples/greet.ts, wraps runner.run in a try and calls writeDefect with exit code 70.
- docs/releases/next.md holds the notes of the next minor version, with the five new conformance case ids, and docs/releases/README.md explains the file.
- The comments of src/contracts/command.ts and of messages.refused and messages.defect in src/internal/messages.ts now say what is cleaned, escaped or kept exact.
- docs/briefs/adopt-in-phax.md lists the differences from phax's copy, and docs/roadmap.md ticks control-characters (2026-12-29).

## Key decisions and why

- The README and the contract comments also say when colours are dropped because an answer cannot be cleaned. — The plan did not ask for it, but an author would otherwise see colours vanish with no explanation.

## Exact locations (file paths and exported names)

- README.md — Text from elsewhere, and colours
- docs/releases/next.md — command-contract, the next version

## What a reader needs to know

- docs/releases/next.md waits for the maintainer to rename it to the version's number at the release; no version, tag or publication was changed.
- The README says of styleText: "You can write colours in render and notes, with any library or with Node's styleText", shows styleText("red", "blocking") in render and styleText("yellow", "checked", { stream: process.stderr }) in notes, and says "styleText looks at stdout unless it is told of another stream. The text of notes is written on stderr, which is why the example names process.stderr there."
- In the phase session, pnpm typecheck, pnpm test and pnpm format:check passed; pnpm check:full, pnpm lint and pnpm knip were not run there because they needed approval, and were left to the gate.

## Deviations and their justifications

- (none)
