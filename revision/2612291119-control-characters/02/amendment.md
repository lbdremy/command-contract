The maintainer has changed the answer on colours (2026-12-29, after reading the last revision). The package offers no
style functions. Remove `styled`, `red`, `bold` and the rest, styled text as a kind of value, and every requirement,
surface element, criterion and non-goal about them. Everything about JSON, documents, the crash function, the control
character set and ordinary text stays as the last revision has it.

The new answer: what goes INTO `render` and `notes` is cleaned, so what comes OUT may hold colours, written with any
library the program likes, or with Node's `styleText`. Everywhere else the text is cleaned whole.

1. `render` and `notes` receive the answer with the control characters removed from every string in it, object keys
   included, at any depth. The runner already encodes the answer with the output contract and decodes it back before it
   calls them (`encode` then `reduced` in `src/internal/runner/run.ts`), so the encoded form is the place to clean.
2. Only these two hooks see the cleaned value. `verdicts` and `handsOver` read the exact one, so that no exit code
   changes, and so do `run`, `texts` and the JSON.
3. After `render` and `notes`, the runner lets through only style sequences: U+001B, `[`, any number of digits,
   semicolons and colons, then `m` (SGR). Every other control character is removed, U+009B included, and so is a
   U+001B that does not start such a sequence. This is the allowlist, and colours and styles are its only entry. It is
   a second barrier: if a render rebuilds a hidden sequence from the cleaned value, such as by decoding base64, the
   worst it can do is style the text. State that limit honestly in the non-goals.
4. When the runner cannot be sure that it cleaned the input, it cleans the output whole, colours included, and the call
   still works. The cases: `notes` beside a document, where the value is never encoded and is handed as it is; an
   encoded answer that is not plain JSON data; and a cleaned form that the output contract no longer decodes, or whose
   cleaned keys collide. The hook then receives the exact value, as today.
5. Style sequences are written on a stream only when it takes colours, meaning a terminal with NO_COLOR unset as today.
   Otherwise the runner removes the whole sequence, so no `[31m` is left in the text. stdout and stderr are decided
   separately, as in the last revision. With `--json`, `note` lines never hold a style sequence, in any form.
6. `Terminal.color` stays. For `render` it speaks of stdout. For `notes` it must speak of stderr, where the notes go:
   today it speaks of stdout. A command written for 0.1.0 therefore still type-checks, and no released conformance case
   has to change. Remove the text about the field leaving and about the two literals.
7. `progress`, `say`, the sentences of declared errors, help, topics, refusals and defects are cleaned whole, with no
   colours: the command hands one finished string, and the runner cannot tell which part came from elsewhere. A
   non-goal says so.
8. The `Io` still has to say of each stream whether it is a terminal and whether it takes colours, and an `Io` copied
   with its `out` set to its `err` must stay right. Keep the shape indicative.

Product goal: complete by default. The one exception is colours in `render` and `notes`, and it does not extend to the
values they receive.

Surface: show a render that uses `import { styleText } from "node:util"`, with what it prints on a terminal, in a pipe
and with a foreign value that holds a colour sequence. That value is cleaned before the render, so `\u001b[32mall good`
shows as `[32mall good`. Note for the plan and the README: Node's `styleText` reads stdout itself by default in recent
versions, so an example for `notes`, or a test without a terminal, has to say which stream it means. Check the
behaviour on Node 22.12, the lowest version the package supports, before writing it down.

Open questions: q-nested-styles no longer has an object. Remove it if you can. If the open questions may not be changed,
say in the planning note that it is moot, and that q-colour is answered by `other`, with the answer above.

Criteria to have at least: the input is cleaned at depth and in keys; verdicts read the exact value; a colour from the
program is kept on a terminal, and gone, with no residue, in a pipe, with NO_COLOR and in JSON; a cursor movement from
the program's own render is removed; notes beside a document are cleaned whole; an answer whose cleaned form no longer
decodes is still written, without colours; `notes` is told of stderr. Do not name a criterion by its id in another
criterion's text, as `ac-style-places` was.

This should make the spec shorter. Cut what no longer earns its place.
