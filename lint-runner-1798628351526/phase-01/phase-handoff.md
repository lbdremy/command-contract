## What was delivered

- The Oxlint findings the plan named in src/internal/runner/{run,json,stdin,outcome,suggest}.ts and src/internal/{catalogue,define,usage}.ts are fixed in the code, without a new baseline entry, disable comment or cast.
- src/internal/usage.ts now exports flagUsage(names, flag), which writes an option's usage for both the usage spec and the root help in src/internal/runner/run.ts.
- The hand-written type predicates the plan named are gone except ofCommandsAlone in src/internal/define.ts: object checks use Predicate.isReadonlyObject, the written-records check uses Schema.is(Schema.Array(Written)), and group or command lookups use filter then find.

## Key decisions and why

- ofCommandsAlone in src/internal/define.ts keeps its 'program is T & ...' return type. — Narrowing program.commands does not narrow program, so removing the predicate needs a cast, an any, or a copy of the program, and defineProgram returns a program of commands alone as the very object it was given.
- flagUsage is shared from usage.ts instead of each file having its own helper for the option-usage ternary. — run.ts and usage.ts held the same three-way choice, and run.ts already imports from usage.ts.

## Exact locations (file paths and exported names)

- src/internal/usage.ts — flagUsage

## What a reader needs to know

- The remaining predicate on ofCommandsAlone does not fail the gate, because type-escapes/no-type-predicate is not yet on in .oxlintrc.json; turning it on would report it.
- Schema.is(Schema.Array(Written)) rejects a written array with holes, which the previous every() check skipped; no test covers such an array.

## Deviations and their justifications

- (none)
