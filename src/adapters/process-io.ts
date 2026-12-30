// The package's one process edge: the process as the runner reads it. No other module of the
// library reads the process.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import nodePath from "node:path";
import { Effect } from "effect";
import type { Io, Output } from "../contracts/command.ts";

/** What the runner reads of a process: Node's `process` is one. Typed by what is read, so that a
 *  dependent needs no Node types, and a test hands any object of this shape. */
export interface HostProcess {
  /** The executable, the script, then the arguments. */
  readonly argv: readonly string[];
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly stdin: AsyncIterable<string | Uint8Array> & { readonly isTTY?: boolean };
  readonly stdout: HostStream & { readonly columns?: number };
  readonly stderr: HostStream;
}

/** A stream of a process the runner writes to. */
interface HostStream {
  readonly isTTY?: boolean;
  readonly write: (text: string) => unknown;
}

const readAll = async (stream: AsyncIterable<string | Uint8Array>): Promise<string> => {
  const decoder = new TextDecoder("utf-8");
  let text = "";
  for await (const chunk of stream) {
    text += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
};

/** Why a file operation failed, as a phrase: Node's `ENOENT: no such file or directory, open 'x'`
 *  as `no such file or directory`. */
const why = (error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/^[A-Z0-9_]+: /u, "").replace(/, [a-z]+ '.*'$/u, "");
};

/** Whether a stream is a terminal: Node sets `isTTY` only on one, whatever its type says. */
const isTerminal = (stream: { readonly isTTY?: boolean }): boolean => stream.isTTY === true;

/** A stream of the process as an `Io`'s output. What it is is read of that stream alone: it takes
 *  colours when it is a terminal while NO_COLOR is unset, and an empty NO_COLOR counts as set. */
function output(stream: HostStream, noColor: string | undefined): Output {
  const terminal = isTerminal(stream);
  return {
    write: (text) =>
      Effect.sync(() => {
        stream.write(text);
      }),
    isTerminal: terminal,
    color: terminal && noColor === undefined,
  };
}

/** The process as the runner reads it: the arguments after the script, stdin read once when a
 *  command declares it, the environment, the width of stdout's terminal, stdout and stderr, and
 *  the files. */
export function processIo(process: HostProcess): Io {
  const columns = process.stdout.columns;
  // Read once, on the first evaluation of `stdin`; every evaluation answers the same text.
  let stdin: Promise<string> | undefined;
  const readStdin = async (): Promise<string> => {
    stdin ??= readAll(process.stdin);
    const text = await stdin;
    return text;
  };
  return {
    argv: process.argv.slice(2),
    stdin: Effect.promise(readStdin),
    stdinIsTerminal: isTerminal(process.stdin),
    readFile: (path) =>
      Effect.tryPromise({
        try: async (): Promise<Uint8Array> => new Uint8Array(await readFile(path)),
        catch: why,
      }),
    writeFile: (path, bytes) =>
      Effect.tryPromise({
        try: async () => {
          await mkdir(nodePath.dirname(path), { recursive: true });
          await writeFile(path, bytes);
        },
        catch: why,
      }),
    env: process.env,
    columns: isTerminal(process.stdout) && typeof columns === "number" ? columns : 80,
    out: output(process.stdout, process.env["NO_COLOR"]),
    err: output(process.stderr, process.env["NO_COLOR"]),
  };
}
