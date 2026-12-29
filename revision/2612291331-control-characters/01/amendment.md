Two facts have changed since the draft. Update only what they make false or needless, and keep the phases as they are.

1. `styleText` was checked on Node 22.12.0 on 2026-12-29, in a pipe and on a terminal:
   - `styleText("red", "x")` gives `\u001b[31mx\u001b[39m` when stdout is a terminal, and `x` in a pipe or with NO_COLOR.
   - With `{ stream: process.stderr }` it does the same from stderr.
   - With `{ validateStream: false }` it gives the sequences everywhere.
   - `styleText(["bold", "red"], "x", { validateStream: false })` gives `\u001b[1m\u001b[31mx\u001b[39m\u001b[22m`.
   So the default already checks stdout on the lowest supported version. In phase 07, replace the check, the `node -e`
   command and the hand-over to the operator with these facts, in the instructions, the order, the verification and the
   handoff. Correct the line under the required commands that calls Node 22.12 an exception to watch. The README may say
   that `styleText` looks at stdout unless it is told of another stream, and shows `{ stream: process.stderr }` for
   `notes`.
2. The spec's criterion ac-json-others was corrected and the spec approved again: it now speaks of a schema's
   `description`, as the plan proposed. The arbitration on the contracts, the introduction that counts the places where
   the spec disagrees with the code, and phase 02's note no longer describe a disagreement. Keep the instruction that no
   `summary` key is added to the contracts, because the released case `catalogue.command` pins the entry.
