/** What the runner says of the options it owns, once: Commander's help and the usage spec both
 *  read it, so the two never differ. */
export const OPTION_HELP = {
  json: "Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines",
  jsonSchema: "Print this command's contracts as JSON Schema, and run nothing",
  programJsonSchema: "Print the program's contracts as JSON Schema, and run nothing",
  out: "Write the document to <path> and answer the file written; - writes it to stdout",
  stdin: (flag: string): string =>
    `read the document from stdin, or from the file attached: --${flag}=<path>`,
  /** The help of a stdin flag whose value is required. */
  stdinValue: (flag: string): string =>
    `read the document from the file named, or from stdin when it is -: --${flag} <file|->`,
  /** The root `--json-schema` of a program that lists it once. */
  anyJsonSchema:
    "Print the program's contracts as JSON Schema, or a command's after its name, and run nothing",
  /** The program's usage flag and its format option. */
  usage: "Print the usage spec, and run nothing",
  usageFormat: "The usage spec's format: kdl",
} as const;
