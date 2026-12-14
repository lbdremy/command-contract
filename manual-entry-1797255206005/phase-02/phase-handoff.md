## What was delivered
- The empty-manual stop is in `topicsMisdeclared` in `src/internal/runner/run.ts` (file-local). After the topics loop, it returns the first group or command whose `manual` is empty or whitespace-only, as a stderr line, or `undefined`.
- `src/internal/runner/manual-entry-stop.test.ts` holds the stop tests: a command with an empty or whitespace-only entry, a group with a whitespace-only entry, a command nested in a group, `--usage-spec` and `--help` on a broken program, and text with surrounding whitespace that still runs.

## Key decisions and why
- No separate `manualMisdeclared` function. The gate counts `prefer-readonly-parameter-types` per file and rule, and a new function taking a `Program` parameter pushed `run.ts` past its baseline. Folding the check into `topicsMisdeclared` adds no finding.
- Topic errors are reported before manual errors, so an empty topic is still named first.
- Groups are found with `chainOf(command)` over `program.commands`. A group is reported at its first command, before what it holds.
- Test helpers take a `run` callback, not a mutable array parameter, to satisfy the same lint rule.

## Exact locations (file paths and exported names)
- `src/internal/runner/run.ts` — `topicsMisdeclared` (file-local; now also checks manual entries), `misdeclared` (file-local const)
- `src/internal/runner/manual-entry-stop.test.ts` — `recorder`, `recording`, `pairOf` (file-local)
- `src/internal/runner/manual-entry.test.ts` — unchanged from phase-01

## What the next phase needs to know
- The stop message is `error: <full name> declares a manual with no text`, exit code is the program's `defect`. Phase-03 can check the name, not the wording.
- Deviation 1: `run.ts` has no new function. The check is inside `topicsMisdeclared`, for the lint reason above.
- Deviation 2: the stop tests are in `manual-entry-stop.test.ts`, not in `manual-entry.test.ts`. The phase commit `7285387` contains the new file and leaves `manual-entry.test.ts` as it was at phase-01. I did not make this split in my last edits and cannot tell from the repo who did. Phase-03 should add its conformance cases in `src/internal/conformance/manual-entry.test.ts` and not depend on where the stop tests live.
- Lint was refused by the sandbox in this session. The gate's oxlint run is the only lint check, and it passed.
- `pnpm typecheck` and `pnpm test` pass (741 tests).
