## What was delivered

- src/internal/control-characters.ts is new and holds the only definition of the control-character set, exporting escapedControls, which writes every such character left raw by JSON.stringify as \u and four lower-case hexadecimal digits.
- encodedText and every function of messages in src/internal/messages.ts now pass their JSON through escapedControls, with layout, key order and parsed values unchanged.
- src/internal/conformance/cases.ts has the new case json.control-characters in the array controlCharacterCases, spread between exitCodeCases and gainCases.
- src/internal/runner/control-character-faults.test.ts is new, with a faulty runner that leaves the characters raw in JSON and fails json.control-characters alone.
- src/internal/control-characters.test.ts, src/internal/messages.test.ts and src/internal/runner/json-control-characters.test.ts are new tests of the set, the exported JSON functions and the runner's JSON.

## Key decisions and why

- The set is a table of code point ranges, and only escapedControls is exported. — no-control-regex refuses a regular expression holding the characters, and Knip refuses an export no shipped code uses; phase 03 adds the function that removes them.
- The conformance case looks for raw characters in its own literal list and does not use escapedControls to check output. — A broken escape function must not be able to pass the case that tests it.

## Exact locations (file paths and exported names)

- src/internal/control-characters.ts — escapedControls
- src/internal/messages.ts — encodedText, messages
- src/internal/conformance/cases.ts — cases

## What a reader needs to know

- In src/internal/runner/control-character-faults.test.ts, rewriting(rewrite) answers a Runner run function with both streams' writes rewritten, and the faulty table lists [fault, runner, failed ids]; later faults can reuse both.
- Module-local helpers in cases.ts that later cases can reuse: HOSTILE, noRawControl, fromJson, field and controlCharacterCases.
- No existing faulty runner in faulty-runners.test.ts fails the new case.
- The lint baseline rejects lower-case hex in string escapes, strings with escaped backslashes that could be String.raw, four-digit hex numbers without a separator (0x20_2a), and conditionals inside test callbacks.
- In the headless session pnpm lint, pnpm knip and pnpm check:full need an approval it does not have, but the gate's own piped oxlint and knip commands run; steme audit was not run by hand.
- Text and documents are still written raw; phases 03 to 05 take them.

## Deviations and their justifications

- (none)
