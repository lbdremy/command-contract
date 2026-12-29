## What was delivered

- src/contracts/command.ts exports a new interface Output { write, isTerminal, color }, also exported from src/index.ts, and Io now has columns, out: Output and err: Output in place of terminal and the out and err functions.
- processIo in src/adapters/process-io.ts builds out and err each from its own stream, and takes columns from stdout, 80 when stdout is not a terminal or has no number.
- src/internal/runner/run.ts writes through io.out.write and io.err.write, and tells render of stdout's color and notes of stderr's color.
- Both in-memory Io helpers accept isTerminal and color facts for each stream.

## Key decisions and why

- The per-stream options are named out and err in src/internal/conformance/memory-io.ts, and outStream and errStream in src/internal/runner/testing/memory-io.ts. — The runner helper already uses out and err for the recorded writes of its MemoryIo and Call results, and released conformance cases still pass terminal to the suite helper.
- parseCall's TerminalSpec in src/adapters/commander.ts holds columns only. — The adapter reads nothing else; whether a stream takes colours is not passed to Commander.

## Exact locations (file paths and exported names)

- src/contracts/command.ts — Io, Output, Terminal
- src/adapters/process-io.ts — processIo, HostProcess
- src/internal/conformance/memory-io.ts — memoryIo, MemoryIoOptions
- src/internal/runner/testing/memory-io.ts — memoryIo, call, MemoryIoOptions

## What a reader needs to know

- In both helpers, a stream given no facts takes color (terminal.color or color, false by default) as both isTerminal and color, so a terminal without colours has to be given through out/err or outStream/errStream.
- Nothing in the runner reads isTerminal yet, and what the runner writes is unchanged; the comments on Document, Terminal, render, notes and document are left for phase-07.
- Lint ratchet traps met here: a new test.each inside an existing describe can trip max-lines-per-function, a mutable array parameter trips prefer-readonly-parameter-types, and a concise arrow returning push() as a void callback trips strict-void-return.
- mise exec -- pnpm and running a python script needed an approval the headless session did not have; plain pnpm scripts ran.

## Deviations and their justifications

- (none)
