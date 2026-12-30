# Execute one implementation phase

You are executing one phase of a multi-phase AI-assisted development workflow.

You must only execute the current phase.

Do not broaden the scope.
Do not anticipate future phases unless strictly necessary to avoid breaking the current phase.
Do not redesign unrelated parts of the system.
Do not add speculative features.
Do not change the planned commit message.
Do not run `git commit` yourself — phax commits your changes after gates pass.
Write `summary.md` inside `.phax-context/` (gitignored phax metadata folder), not at the worktree root.

## Source intent/spec document

(not provided — see the approved plan below)

## Approved plan: shared preamble

# Pay the small lint debt: runner

## Gate profile

`standard`

## Required commands

- (none)

## Plan outline

- phase-01 — Pay the small lint debt: runner ← current phase
  create: (none)
  edit: `src/internal/runner/run.ts`, `src/internal/runner/json.ts`, `src/internal/runner/stdin.ts`, `src/internal/runner/outcome.ts`, `src/internal/runner/suggest.ts`, `src/internal/catalogue.ts`, `src/internal/define.ts`, `src/internal/usage.ts`

The full plan is at `.phax-context/plan.md`; read it only when this phase needs another phase's detail.

## Approved plan: current phase

## phase-01 — Pay the small lint debt: runner {#phase-01-task}

**Recommended model:** claude-sonnet-5-6
**Recommended effort:** high

### Detailed instructions

```text
Pay small lint debt in the files listed: fix every finding named below in the code, so that its entry leaves oxlint-baseline.json. The line numbers are those of the commit the run starts from. Behaviour must not change: no message, output, exit code, public type or test expectation changes, and no test is removed or weakened.

Findings to fix, by file:
- src/internal/runner/run.ts: oxc/no-map-spread (lines 172); eslint/no-nested-ternary (lines 173, 196, 990); unicorn/no-nested-ternary (lines 173, 198, 992); eslint/prefer-named-capture-group (lines 349, 353, 357, 367, 1530); eslint/require-unicode-regexp (lines 349, 353, 357, 363, 367, 564, 599, 1228, 1392, 1530); unicorn/no-array-callback-reference (lines 480, 984); typescript/explicit-function-return-type (lines 1073); unicorn/no-useless-undefined (lines 1794); type-escapes/no-type-predicate (lines 266, 404, 464, 471, 1722)
- src/internal/runner/json.ts: eslint/require-unicode-regexp (lines 116); eslint/no-nested-ternary (lines 131); unicorn/no-nested-ternary (lines 133); type-escapes/no-type-predicate (lines 172)
- src/internal/runner/stdin.ts: eslint/no-nested-ternary (lines 27); unicorn/no-nested-ternary (lines 29); unicorn/no-useless-undefined (lines 168)
- src/internal/runner/outcome.ts: unicorn/no-array-callback-reference (lines 62)
- src/internal/runner/suggest.ts: unicorn/no-array-callback-reference (lines 46)
- src/internal/catalogue.ts: eslint/require-unicode-regexp (lines 102); unicorn/no-array-for-each (lines 119); type-escapes/no-type-predicate (lines 61)
- src/internal/define.ts: unicorn/no-useless-undefined (lines 296); type-escapes/no-type-predicate (lines 243, 304)
- src/internal/usage.ts: eslint/require-unicode-regexp (lines 37, 43); eslint/prefer-named-capture-group (lines 43); unicorn/no-array-callback-reference (lines 59); eslint/no-nested-ternary (lines 66); unicorn/no-nested-ternary (lines 68); type-escapes/no-type-predicate (lines 246)

How:
- typescript/explicit-function-return-type: write the return type the compiler infers today. Never write `any`, and reuse a named type when one exists. In a test helper, a wide inferred type may be given a small local interface.
- unicorn/new-for-builtins: `Object(value)` becomes `new Object(value)`, unless a plainer form without a cast reads better.
- eslint/require-unicode-regexp: add the `u` flag. Drop an escape that `u` refuses; the pattern must match exactly the same texts.
- eslint/prefer-named-capture-group: name the group and read it by its name (`match.groups`), or make it non-capturing when nothing reads it.
- unicorn/no-array-callback-reference: call the function in an arrow that passes only the element, unless the function used the index: then pass it too.
- eslint/no-nested-ternary and unicorn/no-nested-ternary: a small named function with early returns, or an if chain. Parentheses do not fix it.
- oxc/no-map-spread: never use Object.assign on the element, it would mutate it. Build the copy in a small named function, or with concat.
- type-escapes/no-type-predicate (this rule is not yet on in .oxlintrc.json, so the gate does not report it): remove every hand-written `x is T` return type. In a filter callback, delete the annotation and let TypeScript infer the predicate, writing the condition so that it can (`"kind" in entry`, `entry.kind === "group"`, `x !== undefined`). For a named guard, use `Schema.is(...)`, or narrow in place, or return the narrowed value or undefined.
- type-escapes/no-ambient-value (not yet on either): replace the `declare const` with a real definition.
- Other rules: the smallest fix that the rule accepts.

Limits:
- Edit only the listed files. Never edit a protected file (.oxlintrc.json, tsconfig*.json, a baseline, src/package.test.ts): the gate prunes the baselines itself.
- Add no baseline entry, no disable comment, no `as`, no `!`, no `any`, no `@ts-` comment. A fix must not create a finding of another rule: the gate refuses a count above the baseline, including the length of files and functions.
- If one finding cannot be fixed within these limits, leave it as it is and say which one and why in the handoff.
- In src/internal/conformance/cases.ts, a released case never changes what it checks: only types, helpers and spelling change.

```

### Planned files to create

- (none)

### Planned files to edit

- src/internal/runner/run.ts
- src/internal/runner/json.ts
- src/internal/runner/stdin.ts
- src/internal/runner/outcome.ts
- src/internal/runner/suggest.ts
- src/internal/catalogue.ts
- src/internal/define.ts
- src/internal/usage.ts

### Optional files that may be edited

- (none)

### Commit subject

```text
refactor(runner): pay the small lint debt
```

### Commit body

```text
Fixes the small Oxlint findings of these files in the code, so that their entries leave the baseline. Nothing changes in behaviour.
```

## Previous phase handoff

(no previous phase)

## Current phase

{
  "id": "phase-01",
  "title": "Pay the small lint debt: runner",
  "model": "claude-sonnet-5-6",
  "effort": "high",
  "planMarkdownAnchor": "#phase-01-task",
  "plannedFilesToCreate": [],
  "plannedFilesToEdit": [
    "src/internal/runner/run.ts",
    "src/internal/runner/json.ts",
    "src/internal/runner/stdin.ts",
    "src/internal/runner/outcome.ts",
    "src/internal/runner/suggest.ts",
    "src/internal/catalogue.ts",
    "src/internal/define.ts",
    "src/internal/usage.ts"
  ],
  "optionalFilesToEdit": [],
  "mode": "headless",
  "acceptance": null,
  "commit": {
    "subject": "refactor(runner): pay the small lint debt",
    "body": "Fixes the small Oxlint findings of these files in the code, so that their entries leave the baseline. Nothing changes in behaviour."
  }
}

## Protected paths

These files are the operator's decision. No phase may create, change, delete or rename them, by any tool or command.

- .oxlintrc.json
- .oxfmtrc.json
- knip.json
- *-baseline.json
- tsconfig.json
- tsconfig.build.json
- tsconfig.test.json
- vitest.config.ts
- src/package.test.ts
- mise.toml
- mise.lock
- .gitleaks.toml
- scripts/security/**
- scripts/package/**
- scripts/release/**
- steme.unit.json
- steme.workspace.json
- standard/**
- .github/**
- tsconfig-baseline.json
- oxlint-baseline.json
- knip-baseline.json
- phax.json

If a hole cannot be fixed in the code, leave the gate failing and explain the hole in your reply. Never accept it in a protected file, and never work around it.

## Execution rules

- Respect the current phase scope.
- Preserve existing behavior unless the spec explicitly changes it.
- Prefer small, coherent changes.
- Keep architectural boundaries explicit.
- Do not include unrelated refactors.
- Do not implement excluded scope.
- Do not move work from future phases into this phase unless required to keep the current phase coherent.
- Edit files with your file tools, never with an in-place stream editor such as `sed -i`: on macOS, `sed -i -E` writes a `<file>-E` backup beside each file it edits.
- Every deviation from the planned file lists (a planned file not touched, an unplanned (non-optional) file changed, a rename or a deletion) is justified after the gates, in the handoff turn.

## Gate

After each of your turns and before the gate, phax runs these before-gate steps, in order:

- format: pnpm format
- prune-tsconfig: run by phax alone; writes tsconfig-baseline.json
- prune-lint: run by phax alone; writes oxlint-baseline.json
- prune-dead-code: run by phax alone; writes knip-baseline.json

You may run a step's commands yourself, except those of a step run by phax alone.
A step run by phax alone is a protected writer: only it may change the files it writes. Never change them, and never run its command.

After this session ends, phax runs these gate steps, in order:

- local: pnpm typecheck
- local: pnpm exec tsc --showConfig -p tsconfig.json | pnpm holdline tsconfig check --base origin/main
- local: pnpm exec tsc --showConfig -p tsconfig.test.json | pnpm holdline tsconfig check --project tsconfig.test.json --base origin/main
- local: pnpm exec oxlint --type-aware --report-unused-disable-directives-severity=error -f json . | pnpm holdline oxlint check --base origin/main
- local: pnpm format:check
- local: pnpm test
  - on some files: pnpm test <files>
  - on your changes: pnpm test --changed
- structural: pnpm exec knip --production --strict --no-exit-code --reporter @lbdremy/holdline/knip-reporter | pnpm holdline knip check --report reports/knip-default.json --report - --base origin/main
- structural: steme audit --format phax

If a step fails, phax resumes this same session with its output and you fix it here.
While you work, check each change with the narrowest command that covers it.
A step's "on some files" and "on your changes" commands check part of what the step checks.
Replace a placeholder such as <files> with the files you choose. phax does not run these commands.
You need not run a whole gate step before finishing: the gate runs it.

## Required output

At the end, produce `.phax-context/summary.md`, a concise record of what happened in the phase.

The phase handoff is not written in this turn. Once the gates pass and phax commits the phase, it resumes this session for a separate handoff turn, in which you fill `.phax-context/handoff.json` through `phax handoff` commands.

`summary.md` should use this format:

# Phase summary

## Completed

## Decisions made

## Files changed

## Important constraints preserved

## Known limitations

## Follow-up for next phase