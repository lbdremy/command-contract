// The only way from the runner to a stream. `run` wraps the `Io` it is given once, and the runner's
// functions receive the wrapped host, whose streams have no raw `write`: a write says what it
// writes, by its kind. A write added later must choose a kind too; when in doubt it is `text`, the
// one that cleans whole.
import { Effect } from "effect";
import type { Io, Output } from "../../contracts/command.ts";
import {
  withoutControls,
  withoutStylesOrControls,
  withStylesAlone,
} from "../control-characters.ts";

/** A stream as the runner writes on it: what is known of it, and one function for each kind of
 *  write. Whatever its kind, an empty text writes nothing. */
interface Stream extends Pick<Output, "isTerminal" | "color"> {
  /** Text for a person, whoever wrote it: every control character is removed. */
  readonly text: (text: string) => Effect.Effect<void>;
  /** What `render` or `notes` returned. Its style sequences are kept when `coloured` allows it and
   *  this very stream takes colours, and are removed whole otherwise; every other control character
   *  is removed. No other kind of text lets a style sequence through. */
  readonly rendered: (text: string, coloured: boolean) => Effect.Effect<void>;
  /** What `encodedText` or `messages` wrote, as it is: its control characters are escaped. */
  readonly json: (text: string) => Effect.Effect<void>;
  /** A command's document: on a terminal every control character is removed, as in a text, and
   *  elsewhere it is written as it is. Whether the stream takes colours plays no part. */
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
    rendered: (text, coloured) =>
      write(coloured && output.color ? withStylesAlone(text) : withoutStylesOrControls(text)),
    json: write,
    document: (text) => write(output.isTerminal ? withoutControls(text) : text),
  };
}
