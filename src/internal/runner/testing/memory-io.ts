// The runner tests' process, in memory (the library's own test process):
// each write to `out` and `err` kept apart, in order, and the reads of stdin and of files counted.
import { Effect } from "effect";
import { runner } from "../../../commander.entry.ts";
import type { ExitCode, Io, Output, Program } from "../../../index.ts";

export interface MemoryIoOptions {
  readonly argv: readonly string[];
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly stdin?: string;
  /** Stdin is a terminal whose read never ends: evaluating `io.stdin` is counted and dies. */
  readonly stdinIsTerminal?: boolean;
  /** The files that exist, by path, as text. */
  readonly files?: Readonly<Record<string, string>>;
  readonly columns?: number;
  /** Both streams take colours, and each is then a terminal too. */
  readonly color?: boolean;
  /** What is known of stdout, instead of what `color` says of both streams. */
  readonly outStream?: StreamFacts;
  /** What is known of stderr, instead of what `color` says of both streams. */
  readonly errStream?: StreamFacts;
}

/** What an `Io` says of one of its streams, beside how to write on it. */
type StreamFacts = Pick<Output, "isTerminal" | "color">;

export interface MemoryIo {
  readonly io: Io;
  /** Each text written to `out`, in order. */
  readonly out: string[];
  /** Each text written to `err`, in order. */
  readonly err: string[];
  /** How many times `io.stdin` was evaluated. */
  readonly stdinReads: () => number;
  /** The paths read through `io.readFile`, in order. */
  readonly fileReads: () => readonly string[];
  /** The files written through `io.writeFile`, by path, as text. */
  readonly fileWrites: () => Readonly<Record<string, string>>;
}

/** The process as data, in memory: nothing is read from or written to the real one. */
export function memoryIo(options: MemoryIoOptions): MemoryIo {
  const out: string[] = [];
  const err: string[] = [];
  const fileReads: string[] = [];
  const files: Record<string, string> = { ...options.files };
  const writes: Record<string, string> = {};
  let reads = 0;
  const color = options.color ?? false;
  const output = (record: (text: string) => void, facts: StreamFacts | undefined): Output => ({
    write: (text) =>
      Effect.sync(() => {
        record(text);
      }),
    isTerminal: facts?.isTerminal ?? color,
    color: facts?.color ?? color,
  });
  const io: Io = {
    argv: options.argv,
    stdin: Effect.suspend(() => {
      reads += 1;
      return options.stdinIsTerminal === true
        ? Effect.die(new Error("stdin is a terminal: its read was awaited"))
        : Effect.succeed(options.stdin ?? "");
    }),
    stdinIsTerminal: options.stdinIsTerminal ?? false,
    readFile: (path) =>
      Effect.suspend(() => {
        fileReads.push(path);
        const text = files[path];
        return text === undefined
          ? Effect.fail("no such file or directory")
          : Effect.succeed(new TextEncoder().encode(text));
      }),
    writeFile: (path, bytes) =>
      Effect.sync(() => {
        const text = new TextDecoder().decode(bytes);
        files[path] = text;
        writes[path] = text;
      }),
    env: options.env ?? {},
    columns: options.columns ?? 80,
    out: output((text) => {
      out.push(text);
    }, options.outStream),
    err: output((text) => {
      err.push(text);
    }, options.errStream),
  };
  return {
    io,
    out,
    err,
    stdinReads: () => reads,
    fileReads: () => fileReads,
    fileWrites: () => writes,
  };
}

export interface Call {
  readonly code: ExitCode;
  readonly out: string[];
  readonly err: string[];
  readonly stdinReads: () => number;
  readonly fileReads: () => readonly string[];
  readonly fileWrites: () => Readonly<Record<string, string>>;
}

/** A program's run, as one that needs no service: the calls of a test never reach the services
 *  its program asks for, so none is provided. */
export function withoutServices<R>(run: Effect.Effect<ExitCode, never, R>): Effect.Effect<ExitCode>;
export function withoutServices(run: Effect.Effect<ExitCode, never, unknown>): unknown {
  return run;
}

/** Runs a program against an in-memory `Io`. A program may ask for services (the samples' `Todos`)
 *  that the calls of a test never reach, so none is provided. */
export async function call<R>(program: Program<R>, options: MemoryIoOptions): Promise<Call> {
  const memory = memoryIo(options);
  const run = withoutServices(runner.run(program, memory.io));
  const code = await Effect.runPromise(run);
  return {
    code,
    out: memory.out,
    err: memory.err,
    stdinReads: memory.stdinReads,
    fileReads: memory.fileReads,
    fileWrites: memory.fileWrites,
  };
}
