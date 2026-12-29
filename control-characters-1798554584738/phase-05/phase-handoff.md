## What was delivered

- The write kind document of streamOf in src/internal/runner/streams.ts removes every control character when its own output is a terminal, and writes the document as it is otherwise, whatever color and --json say.
- compose in src/internal/runner/run.ts decodes a document given as bytes with ignoreBOM, so a leading byte order mark reaches stdout.
- src/internal/conformance/cases.ts has the new case document.control-characters, and src/internal/runner/control-character-faults.test.ts has two more faulty runners, a redirected document cleaned and a document left on a terminal, each failing document.control-characters alone.
- src/internal/runner/document-control-characters.test.ts is new and tests documents on stdout, in a file, on an Io whose out is its err, and as bytes that are not UTF-8.

## Key decisions and why

- The helpers that take document bytes, hostileDocument and documentByStream in cases.ts and answering in the new test, take a function that returns them. — A Uint8Array parameter is a finding of prefer-readonly-parameter-types past the Oxlint baseline.

## Exact locations (file paths and exported names)

- src/internal/runner/streams.ts — Host, streamOf

## What a reader needs to know

- In the runner, a document is the only write that depends on the isTerminal of an output; processIo still derives color and columns from it.
- The faults of control-character-faults.test.ts and the ids each fails: raw characters in JSON fails json.control-characters; raw characters in text and a mark for each character fail text.control-characters, colours.per-stream and colours.foreign-value; the exact value for render fails output.strip.reduced and colours.foreign-value; a cleaned value for a verdict fails colours.foreign-value; a cursor movement from a render and stderr's colours from stdout fail colours.per-stream; a redirected document cleaned and a document left on a terminal fail document.control-characters.
- Both in-memory Ios, the conformance one and the runner tests' one, decode a written file with a decoder that drops a leading byte order mark; a test of a file's exact bytes replaces writeFile.

## Deviations and their justifications

- (none)
