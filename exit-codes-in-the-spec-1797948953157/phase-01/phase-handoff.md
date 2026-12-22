## What was delivered

- src/internal/usage.ts writes each command's codes as exit_code nodes via exitCodeNodes(depth, codes), the last children of the command's block, and the root's refused and defect codes as two root nodes via exitsNodes(program), replacing after_long_help.
- tailOf(command) in src/internal/usage.ts gives topics only, so long_help and help_md no longer carry an Exit codes: list.
- Conformance: usage.command-exit-codes in the new exitCodeCases array (after manualEntryCases, before gainCases); usage.program-exits, usage.manual-entry, usage.root-header and usage.program-env amended in place.
- src/internal/runner/exit-codes.test.ts checks the --help Exit codes block is unchanged and agrees with the exit_code nodes; usage.test.ts reads them through the real usage CLI.

## Key decisions and why

- The header check the plan called usage.from-definitions was amended in the case usage.root-header — That is where the head[6] after_long_help check lives; it now expects the two root exit_code lines at head[6] and head[7].

## Exact locations (file paths and exported names)

- src/internal/usage.ts — usageSpec
- src/internal/conformance/cases.ts — exitCodeCases

## What a reader needs to know

- usage 7.5.0 JSON: a command's codes are exit_codes [{code, help}] under cmd.subcommands.<name>; the root's are top-level exit_codes, not under cmd.
- Until phase-02 makes exitLabels required, a program without exitLabels gets the two root nodes but no command nodes.
- Beyond the plan, the 64 refused / 70 defect assertion in usage.test.ts was updated to the exit_code text. The new conformance case builds its programs in parameter-free helpers to stay within the lint baseline.

## Deviations and their justifications

- (none)
