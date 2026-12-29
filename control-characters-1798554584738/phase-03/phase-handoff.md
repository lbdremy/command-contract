## What was delivered

- src/internal/runner/streams.ts is new and exports the type Host, the Io with out and err replaced by streams that have no raw write, and streamOf, which wraps an Output into the kinds text (control characters removed), json and document (both written as they are), with isTerminal and color readable.
- src/internal/control-characters.ts exports withoutControls, which removes every control character of a string and puts nothing in its place.
- Every write of src/internal/runner/run.ts goes through a kind of write, and no function below the runner literal has the type Io.
- compose in src/internal/runner/run.ts answers Presented: out and err, each an unstarted Effect<void> whose kind of write is already chosen, and code; present runs out, then err.
- src/adapters/commander.ts tells Commander that both streams have colours, so help keeps its colour sequences until the runner cleans it.
- src/internal/conformance/cases.ts has the new case text.control-characters, and its CallOptions take out and err, the facts of each stream.
- src/internal/runner/control-character-faults.test.ts has two more faulty runners, raw characters in text and a mark for each character, each failing text.control-characters alone; src/internal/runner/text-control-characters.test.ts tests 29 places a text comes from.

## Key decisions and why

- The Io is wrapped in the runner literal of run.ts, field by field, and not by a function of streams.ts that takes an Io. — A declared Io parameter in a new file is a prefer-readonly-parameter-types finding, while the literal's parameter type is inferred; naming each field instead of spreading keeps the methods of an Io that is a class instance.
- An empty text writes nothing, whatever the kind of write, and streamOf holds that rule. — The call sites each repeated it. They still add the final newline before the cleaning, so a render of control characters alone writes a newline.
- The usage spec and a program the runner stops are written as text, and the record of --out and the contracts as json. — The exported usageSpec leaves DEL's neighbours, the C1 and the bidirectional controls, raw and does not change, so the runner cleans what it writes; the other two come from encodedText, which already escapes them.

## Exact locations (file paths and exported names)

- src/internal/runner/streams.ts — Host, streamOf
- src/internal/control-characters.ts — withoutControls, escapedControls
- src/internal/runner/run.ts — runner
- src/internal/runner/testing/hostile-program.ts — hostileProgram

## What a reader needs to know

- In compose, render without --json is written with io.out.text and notes without --json with io.err.text: phase 04 changes these two calls to its own kind. Phase 05 changes what document does in streamOf, where the output's isTerminal is at hand.
- In control-character-faults.test.ts, landing(land) answers a runner that writes land(character) in place of each control character of the call's words, progress, say, render and help. It carries nothing in a call with --json or --out, but runs it through the same functions, because defect.line compares a defect's stack between the two modes.
- defineCommand does not type-check a run that destructures progress or say and answers nothing: the test commands declare an output and answer an empty value with Effect.as.
- In cases.ts, module-local helpers later cases can reuse: HOSTILE_TEXT (HOSTILE once cleaned), TEXT_STREAMS (streams that take colours, streams that are not terminals), talking, sayingLines, failingWithSentence and helpful.
- No test covers the refusal of --out to a path that cannot be written. cli-arguments.property.test.ts was left unchanged: 500,000 sampled words of its Unicode source held no control character.

## Deviations and their justifications

- It holds the program that text-control-characters.test.ts runs. Inside that test file it broke the lint limits on lines and on classes per file, and no baseline entry may be added. — `src/internal/runner/testing/hostile-program.ts`
