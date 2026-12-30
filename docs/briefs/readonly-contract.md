`readonly-contract`: the contract's types made deeply readonly and free of `any`, its classes moved into the
contracts, so that the debt the baselines record for them is paid.

## Why

The package's baselines record what its code still owes its checks, all of it as debt. Much of it has one cause:
`Program`, `Command` and `Located` are not deeply readonly, and `Command<unknown>` types its input as `any`. Oxlint
therefore reports every function that takes one of them (`prefer-readonly-parameter-types`) and every read of a
command's input (the `no-unsafe-*` rules), and `oxlint-baseline.json` holds the counts. The debt grows with each
feature: the topics, the exit codes and the command variables raised it by 16 on 2026-12-11.

## What exists (read it; do not restate it)

- **The baselines:** [`oxlint-baseline.json`](../../oxlint-baseline.json), [`tsconfig-baseline.json`](../../tsconfig-baseline.json)
  (`isolatedDeclarations` off) and the boundary audit's [`steme.baseline.json`](../../steme.baseline.json), each
  entry with why.
- **The `any`s:** named in [`.oxlintrc.json`](../../.oxlintrc.json), in `src/contracts/command.ts` and
  `src/internal/define.ts`: a command's services and context are the program's to decide.
- **The classes the contract names from internal:** `Refused`, `PreflightRefused` and `Written`, defined in
  `src/internal/`, and the `Effect` type, which the contracts may not import.

## Settled (do not reopen)

1. **Paid in the code, never by loosening a check.** An entry leaves a baseline when its findings are gone. One
   exception, which the maintainer decided on 2026-12-30: `.oxlintrc.json` tells the readonly rule that Effect's
   `Effect` type is immutable. It is, and only its declaration misses the word, in seven places. That line paid 261 of
   the 299 readonly findings, so the contract keeps naming Effect's types and needs no type of its own around them.
2. **A dependent's code still compiles.** Readonly parameters accept what dependents pass today; any change a
   dependent must make is in the release notes.

## Open questions

- **The `any`s:** whether generics with defaults can replace them without making `defineProgram`'s inference fail.
- **`isolatedDeclarations`:** whether to annotate every exported value, which the option asks for, in the same change.
- **The order:** the types first, or the classes moved into the contracts first.

## Out of scope

- The tests' imports of Node's modules and of fast-check, which the boundary audit records as debt: tests read files
  and run the usage CLI by their nature.
