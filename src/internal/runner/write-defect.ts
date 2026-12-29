import type { HostProcess } from "../../adapters/process-io.ts";
import { withoutControls } from "../control-characters.ts";
import { defectText } from "./outcome.ts";

/** What stands for a thrown value that cannot be turned into text. */
const UNWRITABLE = "a thrown value that has no text";

/** An `Error`'s message, or its name when the message is empty, and any other value as `String`
 *  writes it. Reading either may throw, as `String` does on an object without a prototype. */
function messageOf(error: unknown): string {
  try {
    if (error instanceof Error) {
      // A program may have assigned either one something that is not a string.
      const said: unknown = error.message === "" ? error.name : error.message;
      return String(said);
    }
    return String(error);
  } catch {
    return UNWRITABLE;
  }
}

/** Reports an error that the runner did not turn into an answer, such as one that reaches the
 *  program's `main`. Writes `defect: `, the error's message and a newline on `host.stderr`, without
 *  any control character. Nothing is written on stdout, and the process is not ended: the program
 *  sets its own exit code. */
export function writeDefect(host: Pick<HostProcess, "stderr">, error: unknown): void {
  host.stderr.write(withoutControls(defectText(messageOf(error))));
}
