// @lbdremy/command-contract/commander: the runner of the contract over commander. It decodes
// each source a command declares with the policy declared beside it, encodes the output, renders
// it, and maps each failure to its exit code: the program's `refused` for a call that does not
// decode, its `defect` for what no command declared. Proved by the conformance suite.
export { processIo } from "./adapters/process-io.ts";
export type { HostProcess } from "./adapters/process-io.ts";
export { runner } from "./internal/runner/run.ts";
export { writeDefect } from "./internal/runner/write-defect.ts";
