## What was delivered
- `CommandDef.manual` and `Grouping.manual` (optional strings) exist in `src/contracts/command.ts`; `Group` inherits it from `Grouping`.
- `defineGroup` accepts `manual`; `flatten` copies it onto a grouping only when declared.
- `src/internal/usage.ts` writes `help_md` on command and group `cmd` headers.
- `src/internal/runner/manual-entry.test.ts` pins the spec and the unchanged terminal output.
- `src/internal/runner/usage.test.ts` pins the verbatim read-back through the `usage` CLI.

## Key decisions and why
- Property order is `help`, `long_help`, `help_md`, then `subcommand_required` on a group. `help_md` is last on a plain group.
- `longHelpOf(help, summary, tail)` and `helpMdOf(manual, tail)` take strings, because another `Command` parameter adds a lint finding past the baseline.
- `usage generate json` names the field `help_md`, so no test-local KDL reader exists.

## Exact locations (file paths and exported names)
- `src/contracts/command.ts`: `CommandDef.manual`, `Grouping.manual`
- `src/internal/define.ts`: `defineGroup`, `flatten` (file-local)
- `src/internal/usage.ts`: `usageSpec` (exported); `tailOf`, `longHelpOf`, `helpMdOf` (file-local)
- `src/internal/runner/manual-entry.test.ts`: `siteOf`, `build`, `header`, `BuildOptions`, `GroupOptions` (file-local)

## What the next phase needs to know
- The runner does not yet stop on an empty or whitespace-only manual entry. The doc comments in `command.ts` already say it does.
- Test builder: `siteOf({ command?: { manual?, topics? }, group?: { manual?, help? }, exitLabels?, usage? })`.
- The program is `site` and its command is `build`. The group `site` exists only when `group` is given.
- The builder takes options, not commands as the plan described: lint rejects parameters typed `Command` or `Program` (`prefer-readonly-parameter-types`).
- Lint findings must stay within `oxlint-baseline.json`. Regexes need the `u` flag, and test bodies cannot hold conditionals.
- `steme audit` refused to run from the agent shell (it could not find `@steme-dev/standard-library`). phax's gates passed afterwards.
- No file-plan deviations.
