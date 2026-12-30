## What was delivered

- The findings listed for phase-01 are fixed in src/internal/conformance/cases.ts, text-mode.test.ts, environment.test.ts, contract-only.test.ts, case-ids.test.ts and src/internal/messages.ts, with no change to what any case checks and no new export.

## Key decisions and why

- inputOfEntry in cases.ts builds properties with Object.fromEntries(Object.entries(new Object(...))). — new Object is typed Object, which does not assign to Readonly<Record<string, unknown>> without a cast.
- The recording runner in text-mode.test.ts is a const typed Runner["run"] instead of an annotated object-literal method. — It satisfies explicit-function-return-type without annotating parameters.

## Exact locations (file paths and exported names)

- (none)

## What a reader needs to know

- require-await and promise-function-async are both on: a callback that only returns a promise must be async and await it, as the cases.map callback in text-mode.test.ts does.

## Deviations and their justifications

- (none)
