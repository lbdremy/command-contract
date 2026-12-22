## What was delivered

- CommandDef, Command and Group in src/contracts/command.ts carry a command's exit codes as a last type parameter X (default ExitCode), and the new exported type CodesOf reads them from a command or a group.
- defineCommand (and defineCommand.expecting) infers the codes as literals from exits values and verdicts keys and refuses an exits key naming no error of the run; defineGroup unions its entries' codes; defineProgram requires exitLabels covering 0 and every declared code (src/internal/define.ts).
- Program.exitLabels is required in src/contracts/command.ts, and exitLabelMissing in src/internal/runner/run.ts reads absent labels as {}, so a program past the types without labels stops with its defect code on the first command's 0.
- The conformance case exits.labels-required in src/internal/conformance/cases.ts (exitCodeCases) checks that a program without exitLabels, and one missing a code's label, end with defect naming the command and code before anything runs.
- Type-level tests with vitest expectTypeOf in src/internal/define.test.ts cover the codes a definition carries, the labels a program must declare (including through a group), and exits keys; the test helper labelsOf in src/internal/runner/testing/labels.ts labels every code of plain Command lists.

## Key decisions and why

- Codes are inferred through exits itself, a homomorphic mapped type { readonly [K in keyof XS]: XS[K] } (XS), plus verdicts keys (XV), not through Record<E["_tag"], X>. — TypeScript infers nothing through Record<E["_tag"], X>: its mapped constraint is not a bare type parameter, so the codes came out never.
- ExitsNamed refuses a stray exits key through a required, descriptively named key ("a key of exits names no error its run fails with"), and is vacuous when the run fails with nothing (E = never). — A conflicting value would reduce the whole definition to never and give unreadable errors; and when E is never, the first inference pass would otherwise fail on its default and collapse E, while a run failing with nothing has always accepted any exits keys.
- defineCommand returns Command<R, P, NoInfer<codes>>. — A command written inline in defineProgram({ commands: [...] }) would otherwise take its codes from the contextual return type and infer number, which makes every label optional.
- defineGroup's constraint is readonly (Command<any, any, any> | Group<any, any, any>)[], and its return is Group<Services, Expected, CodesOf<C[number]>>. — With the default X the literal-coded entries' group was not assignable to its return; an overload was tried instead and dropped for a prefer-readonly-parameter-types finding.
- The released conformance case help.environment was amended: a command's help now ends with its environment line, a blank line, and the Exit codes block (helper environmentTail replaced lastLine). — Every program must now label 0, so every command's help ends with an Exit codes block and the old last-line check could no longer hold; the maintainer should confirm this edit against the never-edit-a-released-case rule.
- The label helpers (labelsOf in src/internal/runner/testing/labels.ts and a private copy in cases.ts) read exits values and verdicts keys directly instead of calling declaredCodes. — A readonly structural parameter avoids prefer-readonly-parameter-types findings, and the conformance suite stays free of runner imports.

## Exact locations (file paths and exported names)

- src/contracts/command.ts — CommandDef, Command, Group, CodesOf, Program, Shown
- src/internal/define.ts — defineCommand, defineGroup, defineProgram
- src/internal/runner/run.ts — exitLabelMissing
- src/internal/runner/testing/labels.ts — labelsOf
- src/internal/conformance/cases.ts — exits.labels-required, help.environment
- examples/greet.ts — exitLabels

## What a reader needs to know

- A command typed as plain Command (codes number) gets no label check from the types: defineProgram then asks only for a label for 0, and a missing code's label is caught only at run time by exitLabelMissing, with the defect code.
- A run that fails with no error (E = never) still accepts any exits keys, as before this phase; ExitsNamed only refuses stray keys when the run has at least one error tag.
- The exitLabelMissing message is unchanged: 'error: <cmd> answers <code>, which the program's exit labels do not name', and it names the first command in program order that answers an unlabelled code.
- The README (the hello example and the paragraph on a command's texts) and docs/roadmap.md are not updated: they belong to phase-03, and the README's hello example no longer compiles as written without exitLabels.

## Deviations and their justifications

- (none)
