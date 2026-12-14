## What was delivered
- `src/internal/conformance/cases.ts` has a `manualEntryCases` array with two new cases, `usage.manual-entry` and `usage.manual-entry-empty`.
- `usage.manual-entry` checks the group and command `cmd` header lines byte for byte, the exit codes and topic after the manual entry, and no `help_md` where no manual entry is declared.
- `usage.manual-entry-empty` checks that an empty or whitespace-only entry stops the program with a defect, names the entry and runs nothing, on a command and on a group.
- `src/internal/conformance/manual-entry.test.ts` asserts that Commander's runner holds both cases.
- `README.md` has a new section, "## A command's texts", before "## Three entries".
- `docs/roadmap.md` has `manual-entry` ticked, dated 2026-12-14.

## Key decisions and why
- `manualEntryCases` is spread in `cases` after `...environmentGainCases` and before `...gainCases`, because the gains' ids must end the table.
- Case fixtures and checks are small top-level helpers (`texted`, `manualSite`, `manualTailed`, `manualHeaders`, `manualTail`). This keeps the new functions short and their parameters readonly, so the Oxlint baseline does not grow.

## Exact locations (file paths and exported names)
- `src/internal/conformance/cases.ts` — `cases` (exported), `manualEntryCases` (file-local)
- `src/internal/conformance/manual-entry.test.ts`
- `README.md`
- `docs/roadmap.md`

## What the next phase needs to know
- This is the last phase of the plan.
- No released case is edited: the diff of `cases.ts` only adds lines. Both new cases are now subject to the same rule once released.
- No file-plan deviation in this phase.
- The gates passed.
- A runner in another language names its tests after the two new case ids.
