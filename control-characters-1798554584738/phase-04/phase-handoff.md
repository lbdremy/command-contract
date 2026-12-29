## What was delivered

- src/internal/runner/cleaned-answer.ts is new and exports cleanedForm: from an encoded form it answers the form without control characters, at any depth and in keys, with changed, or Uncleanable.
- src/internal/control-characters.ts also exports withStylesAlone (style sequences kept, other control characters removed), withoutStylesOrControls (both removed) and withoutStyles (style sequences removed, other control characters left for JSON to escape).
- streamOf in src/internal/runner/streams.ts has the kind rendered(text, coloured), the only write that can let a style sequence through: it does so when coloured is true and the color of its own output is true.
- compose in src/internal/runner/run.ts hands verdicts and handsOver the exact value, and render and notes the shown one, which the local function shownAnswer makes.
- noteLines in src/internal/runner/json.ts removes style sequences before it splits the text into lines, for notes, progress, say and the notice; the exported messages.note is unchanged.
- src/internal/conformance/cases.ts has the new cases colours.per-stream and colours.foreign-value, and src/internal/runner/control-character-faults.test.ts has four more faulty runners with the exact ids each fails.

## Key decisions and why

- An uncleanable answer reaches the write as coloured: false in the Shown pair that compose passes to rendered; terminal.color still says what the stream does. — The approved plan has the runner drop the colours when it writes, and spec 5.10 has the hook told of its stream.
- shownAnswer is in run.ts, and cleaned-answer.ts exports cleanedForm alone. — With shownAnswer beside it, cleanedForm was an export that only tests imported, and the production report of Knip listed it as unused.
- cleanedForm also refuses accessors, properties that are not enumerable, and arrays with a hole or an extra key, which the plan does not name. — Each can hold a text that the walk would not clean, and the exact value would then be shown with colours.
- A value of undefined beside a document keeps the colours of its notes, as one without an output contract does. — The terminology of the spec says that an answer of nothing is not uncleanable, since it holds no text.

## Exact locations (file paths and exported names)

- src/internal/runner/cleaned-answer.ts — cleanedForm
- src/internal/control-characters.ts — withoutControls, withStylesAlone, withoutStylesOrControls, withoutStyles, escapedControls
- src/internal/runner/streams.ts — Host, streamOf
- src/internal/runner/run.ts — runner

## What a reader needs to know

- The kind document of streamOf still writes a document as given, and compose still decodes bytes with a decoder that drops a leading byte order mark: phase 05 changes both.
- A strip contract with an optional key whose declared name holds a control character decodes the cleaned form without that key: render does not see the field, and the answer keeps its colours. A contract that accepts a literal both with and without the character hands render the one without. Both were seen in a trial run, and no test pins them.
- In control-character-faults.test.ts, raw characters in text and a mark for each character now fail text.control-characters and both colours cases. The exact value handed to render also fails output.strip.reduced, because what run answered is not reduced by the contract either.
- In cases.ts, COLOURS, NO_COLOURS, BOTH_COLOURS, red and colouring(text) are module-local helpers that later cases can reuse. A local named row there, or decode in run.ts, shadows a module name, which the linter refuses.
- The comments of src/contracts/command.ts on render, notes and Terminal do not yet mention the cleaned answer or the separate streams: phase 07 edits that file.

## Deviations and their justifications

- (none)
