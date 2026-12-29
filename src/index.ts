// @lbdremy/command-contract, the contract: what a command is, what a program is, what a runner
// does with them. Types, functions that return what they are given, for the inference, and the
// two policies a source declares; no runner. The runner over commander is the `/commander` entry,
// proved by the conformance suite of the `/conformance` entry to apply what each source declares.
export type {
  Command,
  CommandDef,
  Document,
  ErrorText,
  ExitCode,
  Group,
  Grouping,
  GuardedCall,
  GuardRefusal,
  Inputs,
  Io,
  Output,
  Parsed,
  PreflightCall,
  Program,
  ProgramExits,
  ProgramUsage,
  RunContext,
  Runner,
  Source,
  StdinDocument,
  Tagged,
  Terminal,
  Undeclared,
} from "./contracts/command.ts";
export type { Binding } from "./internal/define.ts";
export {
  defineCommand,
  defineGroup,
  defineProgram,
  document,
  DocumentOutput,
  PreflightRefused,
  Refused,
  reject,
  strip,
} from "./internal/define.ts";
export { Written, written } from "./internal/written.ts";
export type {
  Catalogue,
  CommandContract,
  ErrorContract,
  StdinContract,
} from "./internal/catalogue.ts";
export { catalogue, commandContract } from "./internal/catalogue.ts";
export type { ArgShape, Completer, FlagShape } from "./internal/shapes.ts";
export {
  AliasAnnotationId,
  argShapes,
  CompleterAnnotationId,
  declaredCodes,
  exitCodesOf,
  flagShapes,
  fullName,
  isEnvFree,
  kebabCase,
  OptionalValueAnnotationId,
  stdinFlagHelp,
} from "./internal/shapes.ts";
export { OPTION_HELP } from "./contracts/reserved-options.ts";
export { usageSpec } from "./internal/usage.ts";
export type { JsonSchema, RefusalSource } from "./internal/messages.ts";
export { encodedText, messages } from "./internal/messages.ts";
// The refusal annotations a command's schema sets its own refusal texts with, and the path
// notation a program renders a refusal's path in: the refusal walk under ../refusal/ reads them.
export { refusalLabel, refusalMessage, refusalOverride } from "./internal/refusal/adapter.ts";
export { refusalPath } from "./internal/refusal/render.ts";
