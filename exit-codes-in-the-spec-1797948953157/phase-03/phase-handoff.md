## What was delivered

- README.md: the hello program declares exitLabels { 0: "greeted", 3: "no one by that name" }, with a sentence that a program labels 0 and every declared code and the type checker refuses one that does not.
- README.md: the 'A command's texts' paragraph says the reference shows the labelled codes as the entry's Exit Status table, after the program's refused and defect codes, and that --help keeps its Exit codes: block.
- docs/roadmap.md: exit-codes-in-the-spec is ticked, dated 2026-12-22.

## Key decisions and why

- examples/greet.ts was left untouched — It already declares the same exitLabels as the README's hello example.

## Exact locations (file paths and exported names)

- README.md — hello example, A command's texts
- docs/roadmap.md — exit-codes-in-the-spec

## What a reader needs to know

- oxfmt could not be run by hand in the phase turn (approval blocked); formatting of README.md and docs/roadmap.md came from phax's pnpm format step.

## Deviations and their justifications

- (none)
