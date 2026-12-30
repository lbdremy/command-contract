## What was delivered

- The eight test files catalogue, policies, json, outcomes, lifecycle-gains, groups, stdin-flag and usage (`.test.ts`, under src/internal/runner/) no longer carry the Oxlint findings the phase listed; they change no exported symbol and no runtime source.

## Key decisions and why

- In policies.test.ts, the no-stdin command's run is now ({ input }) => runs.none(input) instead of runs.none(undefined). — unicorn/no-useless-undefined refused the literal and the spy requires a parameter; the test only asserts the call count.

## Exact locations (file paths and exported names)

- (none)

## What a reader needs to know

- Where a test reads a nested key from new Object(value), use Reflect.get rather than indexing: the constructed value has type Object, which has no index signature (see the limit lookup in src/internal/runner/catalogue.test.ts).

## Deviations and their justifications

- (none)
