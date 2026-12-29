## What was delivered

- src/internal/runner/write-defect.ts exports writeDefect(host, error), which writes the defect line of a crash on host.stderr, cleaned of control characters.
- The runner's entry, src/commander.entry.ts, exports writeDefect beside runner and processIo, and src/commander.entry.test.ts pins the three values.
- src/internal/runner/write-defect.test.ts is new and tests the spec's example and each kind of thrown value.

## Key decisions and why

- q-crash-text is built as message: the line is 'defect: ', then the error's message alone, with no name and no stack. — The operator decided it, because phax and holdline already write the message alone.
- A thrown value that cannot be turned into text is written as 'defect: a thrown value that has no text'. — writeDefect must not throw while it reads the value, and String throws on an object without a prototype.

## Exact locations (file paths and exported names)

- src/internal/runner/write-defect.ts — writeDefect
- src/commander.entry.ts — writeDefect, processIo, HostProcess

## What a reader needs to know

- For the spec's example, an error with the message 'no' U+001B '[2K database', the exact line written is 'defect: no[2K database' followed by a newline.
- An Error with an empty message is written with its name, and a message that ends with a newline gets no second one.
- writeDefect writes nothing on stdout, sets no exit code and does not end the process; the program does that.
- writeDefect has no conformance case on purpose: it is the package's own function.
- Neither pnpm build nor scripts/package/verify.sh was run in phase-06, since the commands needed approval, so writeDefect has not been imported from a packed install.

## Deviations and their justifications

- (none)
