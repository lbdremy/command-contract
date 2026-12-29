// The only way from the runner to a stream. `run` wraps the `Io` it is given once, and the runner's
// functions receive the wrapped host, whose streams have no raw `write`: a write says what it
// writes, by its kind. A write added later must choose a kind too; when in doubt it is `text`, the
// one that cleans whole.
import { Effect } from "effect";
import type { Io, Output } from "../../contracts/command.ts";
import { withoutControls } from "../control-characters.ts";

/** A stream as the runner writes on it: what is known of it, and one function for each kind of
 *  write. Whatever its kind, an empty text writes nothing. */
interface Stream extends Pick<Output, "isTerminal" | "color"> {
  /** Text for a person, whoever wrote it: every control character is removed. */
  readonly text: (text: string) => Effect.Effect<void>;
  /** What `encodedText` or `messages` wrote, as it is: its control characters are escaped. */
  readonly json: (text: string) => Effect.Effect<void>;
  /** A command's document, as it is. */
  readonly document: (text: string) => Effect.Effect<void>;
}

/** The `Io` as the runner's functions receive it: `runner`, in `run.ts`, makes it. */
export interface Host extends Omit<Io, "out" | "err"> {
  readonly out: Stream;
  readonly err: Stream;
}

/** An output of the `Io`, wrapped: the one place its `write` is called. */
export function streamOf(output: Output): Stream {
  const write = (text: string): Effect.Effect<void> =>
    text === "" ? Effect.void : Effect.suspend(() => output.write(text));
  return {
    isTerminal: output.isTerminal,
    color: output.color,
    text: (text) => write(withoutControls(text)),
    json: write,
    document: write,
  };
}
