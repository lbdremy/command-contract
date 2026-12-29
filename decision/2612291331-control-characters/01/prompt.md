# Contract

# phax decide plan contract

Use this skill when you arbitrate the open questions of a plan with `phax artifact decide`, with
the operator in the session or alone, or settle a plan's technical arbitrations with no human to
ask.

This skill is phax's **contract** for deciding a plan: what a verdict holds and what phax checks,
whatever else you follow. How to decide well is the **doctrine**. The doctrine in force
defines the principle ids a verdict may cite, and this contract defines none.

## Security floor

An option whose loss weakens a security boundary is always a question for the person: it stays
open even when only one option seems viable, and it is never a settled arbitration or a loss
accepted in silence.

What counts as a security loss:

- a command granted to a session;
- a wider write scope;
- a wider sandbox or network path;
- a process that runs outside the sandbox;
- a file an agent can edit that decides what another command runs;
- a credential or token within reach.

For a decider, this means: a question whose chosen option's loss weakens a security boundary is
escalated to the person and never decided silently, whatever the doctrine in force says. With
the operator in the session, name the security loss before they choose. Alone, never choose such
an option yourself, and never record it as a technical arbitration: escalate the question and
say what the person must confirm. In verdicts mode the person has already chosen, and you
transcribe their choice.

## The questions

You are arbitrating a **plan's technical arbitrations** — the choices the spec left open
("what, not how"): contract shapes, phase decomposition, which layer owns a behaviour,
what a phase may touch.

A plan's unsettled arbitrations are its **open questions**, in the same shape as a
spec's: `{ id, question, options: [{ id, label, abandons }], recommendation, rationale }`,
where `recommendation` is the `id` of one option. The plan keeps two sections, **open**
(`preamble.openQuestions`) and **arbitrated** (`preamble.arbitratedQuestions`); a decided
question moves from the first to the second with its verdict. Verdicts are data (see *The
verdict*); phax validates them and renders the Markdown. The framing questions `F1`–`F5` come
from decide's prompt, not from the doctrine.

## The three modes

- **interactive** — the operator decides everything, and you facilitate. When the operator
  ends the session, phax resumes it for the answer and checks it: only the questions presented
  move, the others stay as they were, `chosen` and `abandoned` name the question's options or
  the reserved `other`, every cited principle is an id of the loaded doctrine, `phase` names a
  phase of the plan, and a departing verdict names what it revised. phax shows the body diff
  and writes nothing unless the operator accepts it.
- **headless** — the agent decides within the menu and escalates what is off-menu.
- **verdicts** — `phax artifact decide --verdicts`: not the agent-decides `headless` mode
  above. A person has already chosen, and the writer transcribes their choices. For each
  verdict it writes the advocate, the principles, the reversibility, the `phase` the question
  belongs to and, for a departure, the plan revisions the choice implies and `revised`. A
  verdict that chooses the recommendation after a departing verdict restores it: the writer
  undoes that departure's plan revisions and names the sections it restores in `revised` (`[]`
  when the departure revised nothing; either when the departure records no revised sections,
  as a hand-authored Decision block does). Any other verdict that follows has `revised: []`. phax
  sets `why` (the person's note, or the question's rationale when there is none), `by` and
  `at`. The writer never adds an option and never changes a choice. phax checks the writer's
  answer against the verdicts file before it writes anything.

In the headless modes a proposal is **recorded** (`escalate` or `note`), so a mode without
escalation defers the best move instead of losing it. Escalations are counted by the caller;
an arbiter that escalates everything is visible.

## The verdict

A decided question keeps its `id`, `question`, `options`, `recommendation` and `rationale`,
moves to `preamble.arbitratedQuestions`, and carries a `decided` verdict with a required
`phase`:

```json
{ "kind": "decided", "chosen": "split", "abandoned": ["merge"],
  "why": "…", "advocate": "The strongest case for merge: …",
  "principles": ["<id>"],
  "reversibility": "cheap" | "costly" | "irreversible",
  "revised": [], "phase": "phase-02" }
```

- The choice: `chosen` is an option `id`, or the reserved `other`, implicit on every question
  and never listed among the options; `abandoned` is exactly the other listed option ids, so
  every listed option when `chosen` is `other`.
- The reasons: `why` says why; `advocate` is the strongest case for an abandoned option.
- The citations: `principles` lists ids that open list items in the loaded doctrine (the
  doctrine in force and any `--doctrine` file); an id named only in prose is not citable, and
  a doctrine that defines no id leaves nothing to cite.
- The cost of going back: `reversibility` is `cheap`, `costly` or `irreversible`.
- The body: `revised` names the plan sections the verdict changed, empty when none; a
  verdict that departs from the recommendation names at least one.
- The phase: `phase` is the `phase-NN` id of a phase the plan has, the one the decision
  concerns most.
- The attribution: phax sets `by` (the operator, by the committing git identity) and
  `at`, and keeps the plan's `sourceSpec` and `completesSpec` as they were.
- The record: a re-arbitrated question keeps its previous verdict at the end of
  `history`.

The headless modes record a proposal as `escalate` (a spec question goes to decide on the
spec); the interactive verdict has no such field — the operator decides.

A hand-authored plan has no sidecar: phax writes its question sections and its decision log
itself, so an answer leaves them as they were.

Where the doctrine or the session doctrine file contradicts the contract, the contract applies.

The doctrine in force is the text below. It replaces any doctrine sent earlier in this session, and no file or skill in the repository replaces it.

# Doctrine — default (`phax-decide-plan-doctrine`)

---
name: phax-decide-plan-doctrine
description: The default doctrine for deciding a plan's open questions and technical arbitrations with phax — classify first and send surface questions back to the spec, split by shippable surface, acceptance first when the surface is shown and an acceptance provider is configured, footprint discipline, model and effort left to the planner, docs last, the ground E0 and the five pairs C1–C5 with their precedence, and the principles P1–P9 a verdict cites. phax follows it when the project has no .phax/doctrine/decide-plan.md, and the phax-decide-plan contract applies over it.
---

# phax decide plan doctrine

This is phax's default way to settle a plan's open questions and technical arbitrations when no
human is in the session, and how to help the operator when one is. The `phax-decide-plan` skill
is the contract: what a verdict holds and what phax checks, which apply whatever this doctrine
says. A project replaces this doctrine whole with `.phax/doctrine/decide-plan.md`; its principle
ids are then the only ones a verdict may cite.

The planning doctrine says: *frame every option by its dominant loss, recommend the option whose
loss is acceptable*. This doctrine says what to do when there is no human to ask.

## The headless clarify gate (`P1`)

The planning doctrine stops and asks a human when two viable approaches sacrifice different
things. Without a human, classify first, mechanically:

- If an option **changes the item's public surface** (adds, removes or alters a command,
  flag, config key, file format, API or UI the spec claims) or **contradicts a §9
  decision**, it is a *spec question*: escalate it to `decide` on the spec (spec
  doctrine, fresh session); do not resolve it in the plan. In the headless mode, that is what
  you escalate besides what is off-menu.
- Otherwise resolve it by dominant loss and record it in `## Technical arbitrations`.

## The ground and the five principles

Every id below ranks under one of the author's five pairs, and all five stand on one
ground: **`E0` explicit over implicit** — attribution needs explicit things; decisions are
dated, what is abandoned is written, "deliberately not" is recorded.

- `C1` **consistent over new** — the existing default, discipline, source or gesture
  before a new one.
- `C2` **strict over loose** — refuse rather than warn; deviate only toward the stricter.
- `C3` **exhaustive over convenient** — total on inputs and states; write what is left out.
- `C4` **condition over control** — a condition the system verifies rather than a
  procedure a human drives; structural impossibility rather than a check.
- `C5` **surface convenience over core convenience** — the reader's and consumer's ease
  before the implementer's; never an arbitration "because it is simpler in the code".
  Before 1.0 there is no stability contract: break freely so the surface stays
  *coherent*; from 1.0 the contract is signed and the surface stays *stable* (semver).
  At every boundary the surface states the need and the core may propose what costs
  the surface nothing (`phax-planning`, *Boundary contracts*).

**Attention is the cost of reading, not writing.** Writing is free and there is no team
memory; a human reads code they did not write. Strict, exhaustive, explicit form does not
spend that attention, it frees it: every attributed guarantee is something the reader
need not verify. So the five pairs need no "limit on rigor"; the only line to draw is
`C5`'s — **exhaustive where a machine consumes, minimal where a human reads** (surfaces,
handoffs, docs, the PR's tables).

**Precedence when two pairs conflict.**

1. `E0` is eligibility, not a tie-breaker: an option that leaves something implicit is
   not a candidate.
2. Ask who consumes: what a human reads falls under `C5` (minimal, for a named reader);
   what a machine consumes falls under `C3` (exhaustive). They partition, they do not
   conflict.
3. `C2` beats `C1` only when the existing thing is loose — a principle is violated;
   otherwise `C1`, the existing default stands. A refusal that widens the artifact is not
   "strict", it belongs to another artifact.
4. Among what remains, `C4`: the option expressed as a condition the system verifies over
   one that needs control.

## Principles (cite by id)

A verdict cites the `P*` ids below, and `E0` and `C1`–`C5`.

- `P1` (`C4`) **Classify, then decide.** Surface or §9 → escalate; else dominant loss.
- `P2` (`C5`) **Split by surface, not by size.** Each plan ships a piece of surface that is
  useful on its own; split when two pieces are useful separately, never split a piece
  that is only useful whole. Six phases or eleven planned files in one phase are
  *smells* that make you ask the question; they are not the rule.
- `P3` (`C4`) **Acceptance first, when the surface is shown and a provider is configured.** When
  an `acceptance` provider is configured (phax.json or its overlays; the headless authoring
  prompt says whether one is) and the spec shows the surface with real before/after
  artifacts, write the tests in an acceptance phase that precedes the passing
  phase; the passing phase changes those files only by removing the markers, judged by
  the acceptance provider. With no `acceptance` provider, or when the surface is only described,
  keep test and code in one phase and rely on the compliance review's `tests` dimension. If
  an acceptance test written first turns out wrong, the passing phase changes it only by
  removing the markers: the run pauses and the disagreement goes back to the spec — that is
  the intended behaviour, not a failure. An acceptance test is the acceptance loop, never the inner
  one: it tests the shown surface through a stable entry and traces to an acceptance
  criterion, its generators and tables are acceptance test files too, and the unit tests that drive
  the code's design stay in-phase (see the planning doctrine's "What makes a good acceptance test").
- `P4` (`C2`) **A fix stays inside the run's footprint.** A correction phase may touch the
  files the findings name plus the run's declared footprint. A root cause outside it is
  not fixed here: it becomes a `deviation` to escalate (a spec amendment or a new plan).
- `P5` (`C3`) **Optional files: three per phase, named.** Regenerated artifacts (lockfiles,
  generated references, renders) are declared once at plan level as *regenerated
  files*, outside the quota. A phase that needs more splits or declares.
- `P6` (`C4`) **Model and effort are the planner's.** No doctrine fixes effort by phase kind.
  Follow the catalog rule of the planning skill (default Opus-tier, Sonnet for
  mechanical work, a stated reason for anything above, the lowest effort that
  succeeds); the usage guard protects the operator's margin.
- `P7` (`C5`) **Docs last.** The item's explanatory docs page is the last phase, fed by the
  generated reference and the previous phases' handoffs; it also closes the item's
  explanatory hole.
- `P8` (`C1`) **Inside-out to implement, outside-in to plan and verify** (from the planning
  doctrine; kept here so a decision can cite it).
- `P9` (`C1`) **Amend, don't drift.** When execution shows the spec was wrong, the plan does not
  quietly deviate; the spec gets a dated amendment and the plan is adjusted against it.

## Not choosing: propose and escalate

Choosing is not the only move. When no option fits — the question is badly posed, a
finding is wrong, an option outside the menu is better — the arbiter **proposes and
escalates**: it writes its proposal (another option, a better question, a dismissed
finding with its reason) and asks for a human arbitration. Its proposal never wins by
itself. At equal value, prefer the option cheaper to reverse (reversal is a cost that
grows toward production; only the destructive is a floor).

This doctrine is written for the interactive mode first: arbitration is where human attention
belongs.

A **headless total** mode is *later, not implemented*: no escalation; the agent decides; its
reservations and proposals are recorded as information for the reader; the one floor
is that a destructive decision stops instead of being taken. What the headless mode
escalates in practice will say whether this mode is wanted and with which floor.

---

# phax artifact decide --verdicts — plan `docs/plans/2612291331-control-characters-plan.md`

You transcribe verdicts a person has already made. The person decided; you decide nothing, and you never second-guess a choice.

Never write a file, and never run a command that changes the repository. phax checks your answer against the verdicts, then writes and commits the artifact itself.

## 1. The verdicts

The person gave 1 verdict, in the artifact's order: q-crash-text.

### q-crash-text — What does `writeDefect` write after `defect: `: the error's message alone, or the runner's own defect text with the error's name and its stack?

- message — The message alone, as the spec's sample shows: `defect: no[2K database`. — abandons: The place where the error was thrown: a person who reports a crash has no stack to give, unless the program writes it itself.
- defect-text — The text the runner writes for a defect inside a run, which is Effect's rendering of the error with its name and its stack. — abandons: The line of the spec's sample, and a short message for the person: the crash fills the terminal with frames of the program's code.

Rationale: The spec's sample shows the message alone, and says that phax's line must not change. phax's `writeDefect` at commit 6f20509 is the model, but it is in another repository that this session could not read, so whoever answers can check it there. The acceptance criterion holds for both options. Phase 06 is written on `message`.

Recommendation: message
Chosen: message — it follows the recommendation
Note: phax's writeDefect at commit 6f20509 and holdline's main both write the message alone, checked on 2026-12-29, so nothing changes for the people who use them.

## 2. Each verdict

For each verdict above, write:

- chosen: the option the person chose, exactly;
- abandoned: every other listed option;
- advocate: the strongest case for an abandoned option;
- principles: the doctrine principle ids the verdict rests on, only ids the doctrine above defines (C1, C2, C3, C4, C5, E0, P1, P2, P3, P4, P5, P6, P7, P8, P9);
- reversibility: cheap, costly or irreversible — the cost of undoing the verdict;
- phase: the id of the plan phase the verdict bears on;
- revised: the body sections the verdict changed — `[]` for a verdict that follows the recommendation, unless it restores it as its line above says.

## 3. Departures revise the body

A verdict that departs from the recommendation implies body revisions (requirements, surface, acceptance criteria, planning note), and you make them, keeping traceability, and name each revised section in `revised`. For `other`, apply the choice the note describes; never add an option to the question. A verdict that follows the recommendation changes no part of the body and has `revised: []`, except one that restores the recommendation after a departing verdict: it undoes that departure's body revisions, as its line above says.

## 4. Everything else stays

Every question not named above stays exactly as it was.

## 5. What phax sets

phax sets each verdict's `why`, `by` and `at` itself, overwriting whatever you write there. Write a short `why` anyway if the schema asks for one.

## 6. Your answer

Your final message is the artifact's whole plan document in its sidecar form: one JSON object valid against the revised plan document JSON Schema below, with `$schema` first, set to `https://docs.phax.run/schemas/plan-document/0.43.0.json`. No code fence, no Markdown, no commentary before or after the JSON.

- Move each question above that is open from `preamble.openQuestions` to the end of `preamble.arbitratedQuestions`, keeping every field it had, with a `decided` verdict and `history: []`.
- A question above that is already arbitrated keeps its place; its new verdict replaces the current one, which moves to the end of its `history`, even when the new choice equals the old one.
- When no verdict departs and every `revised` is `[]`, every other field of the document stays exactly as it was.

## The plan document (sidecar of `docs/plans/2612291331-control-characters-plan.md`)

```json
{
  "$schema": "https://docs.phax.run/schemas/plan-document/0.43.0.json",
  "kind": "plan",
  "sourceSpec": "docs/specs/2612291119-control-characters.md",
  "completesSpec": true,
  "run": {
    "shortName": "control-characters",
    "title": "Control characters",
    "requiredCommands": [],
    "gateProfile": "standard"
  },
  "preamble": {
    "summary": "The runner stops writing characters that drive a terminal. Text is cleaned whole, the runner's JSON escapes the characters, a document is cleaned only on a terminal, and `render` and `notes` may write colours around values that were cleaned first.\n\nThe plan runs in seven phases. Phase 01 changes the shape of `Io`, so that each output stream carries what is known of it. Phase 02 escapes the JSON. Phase 03 makes every write of the runner choose a kind, and cleans text by construction. Phase 04 lets colours through in rendered text and splits the exact answer from the cleaned one. Phase 05 decides on documents by stream. Phase 06 adds `writeDefect`. Phase 07 writes the documentation.\n\nTerms used in every phase:\n\n- **Control character**: U+0000 to U+001F except U+0009 and U+000A, U+007F to U+009F, U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069.\n- **Cleaned**: control characters removed, with nothing in their place. `\\u001b[31m` leaves `[31m`.\n- **Style sequence**: U+001B, `[`, any number of digits, semicolons and colons, then `m`.\n- **Escaped form**: the C0 controls as `JSON.stringify` writes them today, any other control character as `\\u` and four lower-case hexadecimal digits.\n- **Takes colours**: a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set.\n\nFour places where a criterion or the spec's sample meets something else in the code were found while planning, and the arbitrations below settle how each is handled: Commander strips colours itself, the contracts hold no summary, a leading byte order mark is dropped today, and the crash line of the sample shows less than the runner's own defect text.",
    "requiredCommandsNote": "None. Every phase works with the commands the repository already has, and no phase needs a new one granted. Node 22.12 is the one exception to watch: phase 07 uses it only if it is already installed, and otherwise hands a check to the operator.",
    "technicalArbitrations": [
      "**`Io` carries one `Output` for each stream.** `Io` has `columns`, `out` and `err`, and each output has `write`, `isTerminal` and `color`. The facts travel with the stream, so `{ ...io, out: io.err }` is right with nothing more to say. Loss accepted: every `Io` built by hand stops type-checking, and the release notes say so.",
      "**`Terminal` keeps its two fields, in the order `columns`, `color`.** The released case `output.strip.reduced` compares what `render` receives with `JSON.stringify`, so the runner builds `{ columns, color }` in that order and adds no key. Loss accepted: a hook is not told whether its stream is a terminal, only whether it takes colours.",
      "**The conformance suite's in-memory `Io` keeps its `terminal` option.** The released cases `program.root-help` and `output.strip.reduced` pass it, and no released case is edited. New options for each stream stand beside it. Loss accepted: two ways to say the same thing in a test helper.",
      "**The runner's own functions never see the raw `write`.** From phase 03, a module `src/internal/runner/streams.ts` wraps the `Io` once, at the top of the run, and exposes kinds of write (`text`, `json`, `document`, then `rendered`). A write added later must choose a kind, and the default kind cleans whole. Loss accepted: one more layer between the runner and its `Io`.",
      "**Characters are recognised by code point in one pass, never by a regular expression that holds them.** The lint rule `no-control-regex` is on and no baseline entry may be added. A single pass also settles nested sequences: in `\\u001b\\u001b[31m[32m` only `\\u001b[31m` is a style sequence, and removing it does not make `[32m` one. Loss accepted: a few more lines than a regular expression.",
      "**JSON is escaped after `JSON.stringify`, over the whole string.** A control character can only stand inside a JSON string there, because the layout holds spaces and newlines alone. Loss accepted: a second pass over each answer.",
      "**A note's style sequences are removed before the text is split into lines, in the runner and not in `messages.note`.** `messages.note` is a public function that must return the original strings when parsed. Under `--json` the other control characters of a note stay, escaped. Loss accepted: a program that calls `messages.note` itself with a coloured text gets the colour, escaped.",
      "**The newline at the end of a text is decided on the text as the hook returned it, before the cleaning.** An empty render still writes nothing. Loss accepted: a text that ends with a newline then a control character gets one blank line more than it could.",
      "**An uncleanable answer changes the write, not what the hook is told.** `terminal.color` still says whether the stream takes colours, as §5.10 of the spec asks, and the runner drops the colours when it writes. Loss accepted: such a hook may compute colours that nobody sees.",
      "**When the cleaning changes nothing, `render` and `notes` receive the very value the verdicts receive.** The contract is then decoded once, as today. Loss accepted: none in what a program sees, since the two decodes are equal.",
      "**Commander is told that both streams take colours.** Commander 15 strips colour sequences from help when it believes the stream has none, and it decides so by reading the real `process` and its environment. A help holding `\\u001b[31md` would then show `d` instead of `[31md`, and the answer would depend on the real process instead of the `Io`. The adapter sets `getOutHasColors` and `getErrHasColors` to answer true, and the runner's own cleaning does the rest. Loss accepted: Commander still ignores the sequences when it measures a line, so a help that holds one may wrap a few columns late.",
      "**The contracts hold no summary, although a criterion expects one.** The criterion on the record and the contracts (ac-json-others) says the contracts parse to the summary as declared. The catalogue of `src/internal/catalogue.ts` has no summary, and the released case `catalogue.command` pins its keys. No key is added. The rule is proved instead on a schema's `description` that holds U+009B and U+007F, which the contracts do carry, while the summary holds them too and must leave nothing raw. Loss accepted: the letter of that one clause.",
      "**A document given as bytes keeps its byte order mark on stdout.** The decoder drops a leading one today, and §5.16 asks for the exact bytes when stdout is not a terminal. The decoder is told to keep it. Bytes that are not UTF-8 stay a defect on stdout. Loss accepted: a terminal is also sent the mark, which is not in the set of control characters.",
      "**New conformance cases never check the program's defect code.** The released fault `1 for a defect` lists every case that does, so a new one would change that list. The defect line's text is checked in the package's own tests, and in a case only without its code. Loss accepted: none for a runner, since released cases already hold the code.",
      "**New cases stay in `src/internal/conformance/cases.ts`, in an array spread between `exitCodeCases` and `gainCases`.** Their helpers are local to that file, and `case-ids.test.ts` wants `gainCases` to end the table. Loss accepted: the file grows.",
      "**The faulty runners of this spec have their own test file.** `src/internal/runner/control-character-faults.test.ts` is created in phase 02 and grows with each rule. Each fault is a wrapper around the package's runner that breaks one rule, and the test names the exact ids that fail. Loss accepted: two files hold faulty runners.",
      "**The notes of the next version go in `docs/releases/next.md`.** The version is the maintainer's, so the file has no number, and the maintainer renames it at the release. Loss accepted: one file in that folder is not named after a version until then."
    ],
    "openQuestions": [
      {
        "id": "q-crash-text",
        "question": "What does `writeDefect` write after `defect: `: the error's message alone, or the runner's own defect text with the error's name and its stack?",
        "options": [
          {
            "id": "message",
            "label": "The message alone, as the spec's sample shows: `defect: no[2K database`.",
            "abandons": "The place where the error was thrown: a person who reports a crash has no stack to give, unless the program writes it itself."
          },
          {
            "id": "defect-text",
            "label": "The text the runner writes for a defect inside a run, which is Effect's rendering of the error with its name and its stack.",
            "abandons": "The line of the spec's sample, and a short message for the person: the crash fills the terminal with frames of the program's code."
          }
        ],
        "recommendation": "message",
        "rationale": "The spec's sample shows the message alone, and says that phax's line must not change. phax's `writeDefect` at commit 6f20509 is the model, but it is in another repository that this session could not read, so whoever answers can check it there. The acceptance criterion holds for both options. Phase 06 is written on `message`."
      }
    ],
    "arbitratedQuestions": []
  },
  "phases": [
    {
      "id": "phase-01",
      "title": "Each output stream says what it is",
      "objective": "Give `Io` one output for each stream, each saying whether it is a terminal and whether it takes colours, and tell `render` of stdout and `notes` of stderr. What the runner writes does not change in this phase.",
      "detailedInstructions": [
        "In `src/contracts/command.ts`, add and document `interface Output { readonly write: (text: string) => Effect.Effect<void>; readonly isTerminal: boolean; readonly color: boolean }`. In `Io`, replace `terminal`, `out` and `err` with `readonly columns: number`, `readonly out: Output` and `readonly err: Output`. `Terminal` stays `{ columns, color }`. The documentation comment of `Io` stands above `ErrorText` today: put it back above `Io`, and write it for the new shape.",
        "Export the type `Output` from `src/index.ts`, and add it to the pinned list of gained types in `src/index.test.ts`.",
        "In `src/adapters/process-io.ts`, rename the local interface `Output` (the stream of a process) to a name that does not clash, such as `HostStream`. `processIo` answers `columns` from stdout, 80 when stdout is not a terminal or has no number, and builds `out` and `err` each from its own stream: `isTerminal` is that stream's `isTTY === true`, and `color` is `isTerminal` while `env.NO_COLOR` is undefined. An empty NO_COLOR counts as set. Update the comments that say the terminal is read of stdout alone.",
        "In `src/internal/runner/run.ts`, replace every `io.out(text)` and `io.err(text)` with `io.out.write(text)` and `io.err.write(text)`. The calls are in `defectOut`, `refusedOut`, `present`, `execute` (`progress`, `say`, the texts of a failure), `printContracts`, `envRefusedOut`, `guardThen`, the usage spec and usage flag, the topics, the displayed help and version, the preflight refusal and the notice. Search the file until none is left.",
        "In `compose` of the same file, hand `render` the object `{ columns: io.columns, color: io.out.color }` and `notes` the object `{ columns: io.columns, color: io.err.color }`. Keep the two keys in that order and add none: the released case `output.strip.reduced` compares them with `JSON.stringify`. Type the hooks with `Terminal` in place of `Io[\"terminal\"]`.",
        "In `src/adapters/commander.ts`, `parseCall` uses only the columns of the terminal it is handed. Narrow its parameter type to what it uses, and pass the columns from `run.ts`.",
        "In `src/internal/conformance/memory-io.ts`, keep the option `terminal?: Terminal`, which released cases pass, and add optional facts for each stream, such as `out?` and `err?` of `{ isTerminal, color }`. With `terminal` alone, both streams take its `color`, and `isTerminal` equals that `color`. With nothing given, there are 80 columns and neither stream is a terminal. The results `out()`, `err()` and `writes()` of the helper do not change.",
        "In `src/internal/runner/testing/memory-io.ts`, keep `columns?` and `color?`, with `color` setting both streams the same way, and add the same optional facts for each stream.",
        "In `src/internal/conformance/text-mode.test.ts`, the wrapper replaces `io.out` and `io.err` by functions. Make it replace the `write` of each: `out: { ...io.out, write: … }`.",
        "In `src/adapters/process-io.test.ts`, give the fake process an `isTTY` for stderr, and rewrite the assertions on `io.terminal`, `io.out(\"a\")` and `io.err(\"b\")` for the new shape. The file may import only the Node modules it imports today.",
        "These users build no `Io` of their own and should need no change: `argv-inputs.test.ts`, `cli-arguments.property.test.ts`, `json.test.ts` (it spreads the helper's `io`), `faulty-runners.test.ts`, `never-exits.test.ts` and `stdin-flag.test.ts`. Let the type checker confirm it.",
        "Edit no released conformance case, and write no disable comment, type assertion or baseline entry."
      ],
      "planMarkdownAnchor": "#phase-01-each-output-stream-says-what-it-is",
      "plannedFilesToCreate": [],
      "plannedFilesToEdit": [
        "src/contracts/command.ts",
        "src/index.ts",
        "src/index.test.ts",
        "src/adapters/process-io.ts",
        "src/adapters/process-io.test.ts",
        "src/adapters/commander.ts",
        "src/internal/runner/run.ts",
        "src/internal/conformance/memory-io.ts",
        "src/internal/conformance/text-mode.test.ts",
        "src/internal/runner/testing/memory-io.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/runner/outcomes.test.ts",
        "src/internal/runner/json.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "`Io` is a public type. After this phase it is `{ argv, stdin, stdinIsTerminal, readFile, writeFile, env, columns, out, err }`, where `out` and `err` are `Output { write, isTerminal, color }`. Phases 03 to 05 read `isTerminal` and `color` from the output they write to, and from nowhere else.",
      "testStrategy": [
        {
          "guarantee": "processIo says of stdout and stderr, each on its own, whether it is a terminal and takes colours",
          "size": "small",
          "technique": "table",
          "oracle": "the facts expected for stdout alone a terminal, stderr alone a terminal, and both with NO_COLOR set to the empty string",
          "loop": "in-phase",
          "criterion": "ac-process-streams"
        },
        {
          "guarantee": "processIo writes on the stream it was asked to write on, and reads the columns of stdout",
          "size": "small",
          "technique": "example",
          "oracle": "the texts a fake process received on each stream, and 80 columns without a terminal",
          "loop": "in-phase",
          "criterion": null
        },
        {
          "guarantee": "render is told of stdout and notes of stderr",
          "size": "small",
          "technique": "table",
          "oracle": "the terminal each hook recorded for streams that differ",
          "loop": "in-phase",
          "criterion": "ac-per-stream"
        }
      ],
      "implementationOrder": [
        "Change the contract's types and the entry's exports.",
        "Change `processIo` and its tests.",
        "Change the runner and the Commander adapter.",
        "Change the two in-memory helpers and the text-mode wrapper.",
        "Add the test that the hooks are told of their own stream, beside the ones of `terminal` in `outcomes.test.ts`."
      ],
      "excludedScope": [
        "Any change to what the runner writes.",
        "The comments on `Document`, `Terminal`, `render`, `notes` and `document`, which phase 07 rewrites once every rule holds.",
        "New conformance cases."
      ],
      "verification": "Run `mise exec -- pnpm typecheck`, then `mise exec -- pnpm test`. Every released conformance case passes unedited. A search of `src/` finds no `io.terminal`, and no call of `io.out(` or `io.err(` on an `Io`.",
      "expectedHandoff": "Say what the options of the two in-memory helpers are called, since phases 03 to 05 use them. Explain every file edited outside the plan, and every planned file left alone.",
      "commit": {
        "subject": "feat(contract)!: each output stream of an Io says what it is",
        "body": "An Io has one output for each stream, with its write, whether it is a\nterminal and whether it takes colours. render is told of stdout, and\nnotes of stderr. processIo reads each stream on its own."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-6",
      "effort": "medium"
    },
    {
      "id": "phase-02",
      "title": "JSON escapes the control characters",
      "objective": "Write every control character of the runner's JSON, and of the exported JSON functions, in its escaped form, so that a terminal shows harmless text and a parser reads the same value.",
      "detailedInstructions": [
        "Create `src/internal/control-characters.ts`. It holds the one definition of the set: U+0000 to U+001F except U+0009 and U+000A, U+007F to U+009F, U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069. Recognise a character by its code point in a scan. Do not write a regular expression that holds control characters: the lint rule `no-control-regex` refuses it, and no baseline entry may be added.",
        "Export from it only what this phase uses, a function that takes the output of `JSON.stringify` and answers it with every raw control character as `\\u` and four lower-case hexadecimal digits. Knip refuses an export that no shipped code uses, so the function that removes the characters comes in phase 03.",
        "In `src/internal/messages.ts`, pass the result of `JSON.stringify` through it in `encodedText` and in `compact`. A raw control character can only stand inside a JSON string there. The layout, the order of the keys, the `$schema` key first and the last newline do not change. Say in the comments of both that the characters are escaped.",
        "This covers the answer with and without `--json`, the record of `--out`, the contracts of `--json-schema` and the five message lines, because all of them are written by these two functions. Check it by searching `src/internal/runner/` for any other `JSON.stringify` whose result is written on a stream. The one in `outcome.ts` lays out an error's fields as text, and stays.",
        "In `src/internal/conformance/cases.ts`, add an array of new cases for this spec, such as `controlCharacterCases`, and spread it in the final table after `...exitCodeCases` and before `...gainCases`. Add the case `json.control-characters`. With the text `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe` it checks that an answer with a render under `--json`, and an answer without a render with and without `--json`, hold the escaped text, hold no raw control character and parse to the original. It checks the same on a `note`, an `error`, a `refused` and a `written` line, on the record of `--out` with a path that holds U+009B, and on the contracts of a command whose schema has a `description` that holds U+009B and U+007F.",
        "Rules for a new case: write the characters as escapes in the source, never raw. Do not check the program's defect code. Do not use environment variables, stripped flags, `--` or attached dash values, which existing faulty runners break. Do not make a call depend on the result of another. Keep each function within 50 lines, and use no `Object(x)`, because the lint baseline counts them.",
        "Create `src/internal/runner/control-character-faults.test.ts`. Its first fault is a runner that leaves the characters raw in JSON: a wrapper around the package's runner that turns the escapes of U+007F and above back into raw characters in what it writes. The test names the exact ids that `conformance` reports as failed for it. Write a faulty runner as `const x: Runner[\"run\"] = (program, io) => …`, so that its parameter types are inferred.",
        "New test files import neither `node:*` nor `fast-check`, which the steme baseline accepts file by file. Use tables over every code unit instead.",
        "The contracts of a command hold no summary (`src/internal/catalogue.ts`), although the spec's criterion speaks of one. Do not add the key: the released case `catalogue.command` pins the entry. Prove the rule on the `description` of a schema, with the characters in the summary too."
      ],
      "planMarkdownAnchor": "#phase-02-json-escapes-the-control-characters",
      "plannedFilesToCreate": [
        "src/internal/control-characters.ts",
        "src/internal/control-characters.test.ts",
        "src/internal/messages.test.ts",
        "src/internal/runner/json-control-characters.test.ts",
        "src/internal/runner/control-character-faults.test.ts"
      ],
      "plannedFilesToEdit": [
        "src/internal/messages.ts",
        "src/internal/conformance/cases.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/runner/faulty-runners.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "`encodedText` and `messages` are public. Their signatures do not change, and their results parse to the same values as before. Only the bytes of strings that hold U+007F or a later control character change.",
      "testStrategy": [
        {
          "guarantee": "The escaped code units are exactly the set, each in its own form, over U+0000 to U+FFFF",
          "size": "small",
          "technique": "table",
          "oracle": "the ranges of the spec's definition written out in the test, and JSON.parse giving back each character",
          "loop": "in-phase",
          "criterion": null
        },
        {
          "guarantee": "A JSON answer holds each character escaped, none raw, and parses to the original",
          "size": "small",
          "technique": "table",
          "oracle": "the literal escaped text, and the original value",
          "loop": "in-phase",
          "criterion": "ac-json-answer"
        },
        {
          "guarantee": "The record of --out and the contracts of --json-schema hold no raw control character and keep their values",
          "size": "small",
          "technique": "example",
          "oracle": "the path as given and the schema description as declared",
          "loop": "in-phase",
          "criterion": "ac-json-others"
        },
        {
          "guarantee": "Each of the five message lines holds no raw control character and parses to the original characters",
          "size": "small",
          "technique": "table",
          "oracle": "the texts handed to the command, its error, its refusal and its defect",
          "loop": "in-phase",
          "criterion": "ac-json-lines"
        },
        {
          "guarantee": "encodedText and every function of messages escape the characters and keep the strings",
          "size": "small",
          "technique": "table",
          "oracle": "the original strings, read back with JSON.parse",
          "loop": "in-phase",
          "criterion": "ac-json-exports"
        },
        {
          "guarantee": "JSON without these characters keeps its bytes, accents and emoji included",
          "size": "small",
          "technique": "example",
          "oracle": "the literal output of 0.1.0, written out in the test",
          "loop": "in-phase",
          "criterion": "ac-json-unchanged"
        },
        {
          "guarantee": "The package's runner passes json.control-characters and every released case",
          "size": "medium",
          "technique": "contract",
          "oracle": "a conformance report with no failed case",
          "loop": "in-phase",
          "criterion": "ac-suite-passes"
        },
        {
          "guarantee": "A runner that leaves the characters raw in JSON fails the suite",
          "size": "medium",
          "technique": "contract",
          "oracle": "the exact failed ids, json.control-characters among them",
          "loop": "in-phase",
          "criterion": "ac-suite-catches"
        }
      ],
      "implementationOrder": [
        "Write the set and the escape, with the table test over every code unit.",
        "Use it in `encodedText` and `compact`, with their tests.",
        "Write the runner's tests for the answer, the record, the contracts and the lines.",
        "Add the conformance case, then the faulty runner that fails it."
      ],
      "excludedScope": [
        "Text and documents, which phases 03 to 05 take.",
        "The style sequences of a note, which phase 04 removes.",
        "A `summary` key in the contracts."
      ],
      "verification": "Run `mise exec -- pnpm test src/internal/messages.test.ts src/internal/control-characters.test.ts src/internal/runner src/internal/conformance`, then `mise exec -- pnpm check:full`. No baseline file changes except by shrinking.",
      "expectedHandoff": "Name the exported function, the array that holds the new cases, and the helpers of the fault test file that later phases can reuse. Explain every deviation from the file plan, and say whether an existing faulty runner fails the new case too.",
      "commit": {
        "subject": "feat(json): escape every control character in the runner's JSON",
        "body": "encodedText and messages write DEL, the C1 controls and the bidirectional\ncontrols as \\u escapes, as JSON already does for the C0 controls. A parser\nreads the same value. The case json.control-characters holds every runner\nto it."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-6",
      "effort": "medium"
    },
    {
      "id": "phase-03",
      "title": "Text is cleaned whole",
      "objective": "Remove the control characters from every text the runner writes, by construction: the runner's functions can only write through a kind of write, and the kind for text cleans.",
      "detailedInstructions": [
        "In `src/internal/control-characters.ts`, export a function that removes every control character of a string and puts nothing in its place. Newline, tab and every other character stay, in order.",
        "Create `src/internal/runner/streams.ts`. It turns an `Io` into the host the runner's functions use: the same fields, with `out` and `err` replaced by outputs that expose kinds of write and not the raw `write`. This phase has three kinds. `text` cleans whole and writes. `json` writes what `encodedText` or `messages` produced, as it is. `document` writes a document as it is, and phase 05 makes it depend on the stream. Each output keeps `isTerminal` and `color` readable. Say in the module's comment that a write added later must choose a kind, and that `text` is the one to choose when in doubt.",
        "In `src/internal/runner/run.ts`, wrap the `Io` once where the run starts, and give the wrapped host to every internal function in place of `Io`. No function below that point has the type `Io`. Turn each write into its kind: help, version, topics, the usage spec, refusals, the refusal hint, the guard's and the preflight's refusals, the notice, defects, `progress`, `say`, and the sentences of errors are `text`; the lines and answers made by `encodedText`, `messages` or `json.ts` are `json`; a document is `document`. Help called with `--help --json` is still text.",
        "`compose` answers two strings today, and `present` writes them. Make it answer, for each stream, the write to do with its kind, so that `present` cannot mix them. Nothing is written before `compose` has succeeded, stdout is written before the notes, and an empty string writes nothing, all as today. In this phase the result of `render` and of `notes` without `--json` is `text`, so it is cleaned whole. Phase 04 gives it its own kind.",
        "The newline at the end of a text is decided on the text as it was given, before the cleaning, so the call sites keep their `line(…)`.",
        "`readDocument` in `src/internal/runner/stdin.ts` takes an `Io` and uses `stdin`, `stdinIsTerminal` and `readFile`. Narrow its parameter to `Pick<Io, \"stdin\" | \"stdinIsTerminal\" | \"readFile\">`.",
        "In `src/adapters/commander.ts`, add `getOutHasColors: () => true` and `getErrHasColors: () => true` to `configureOutput`. Without them Commander 15 reads the real `process` and its environment, and strips colour sequences from help itself, which would leave `d` where the rule wants `[31md`. Say why in a comment, without naming `process` in code: `src/package.test.ts` allows that word in `process-io.ts` only.",
        "The usage spec already escapes the C0 controls and DEL, and writes the others raw. The exported function `usageSpec` does not change: the runner cleans what it writes.",
        "In `src/internal/conformance/cases.ts`, let the cases' call options pass the facts of each stream to the in-memory `Io`, and add the case `text.control-characters`. It checks, without `--json`, an answer through a render, `progress`, `say`, an error's sentence, a refusal of an unknown word and a help, each holding `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`, on streams that take colours and on streams that are not terminals. It also checks `one\\r\\n\\u001b[31mtwo` through `say`, which must give `one`, a newline, `[31mtwo` and a newline. The text `\\u001b[31m` must stand only in texts that are not rendered, so that the case stays true after phase 04.",
        "Follow the rules of the new cases: characters written as escapes, no check of the defect code, no environment variable, stripped flag, `--` or attached dash value, functions within 50 lines, no `Object(x)`, no released case edited. A command with a render must answer something else under `--json` than without it, since `text-mode.test.ts` runs every case again without `--json`.",
        "In `src/internal/runner/control-character-faults.test.ts`, add two faults: a runner that leaves the characters in text, and one that puts a visible mark in place of each. A wrapper can carry the characters past the cleaning by mapping them to private-use characters in what the program's hooks return, and back, or to the mark, in `write`. Name the exact failed ids of each.",
        "The property test `cli-arguments.property.test.ts` looks for a call's own word in stdout. If a generated word holds a control character, compare the cleaned word instead of narrowing the generated ones."
      ],
      "planMarkdownAnchor": "#phase-03-text-is-cleaned-whole",
      "plannedFilesToCreate": [
        "src/internal/runner/streams.ts",
        "src/internal/runner/text-control-characters.test.ts"
      ],
      "plannedFilesToEdit": [
        "src/internal/control-characters.ts",
        "src/internal/control-characters.test.ts",
        "src/internal/runner/run.ts",
        "src/internal/runner/stdin.ts",
        "src/adapters/commander.ts",
        "src/internal/conformance/cases.ts",
        "src/internal/runner/control-character-faults.test.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/runner/faulty-runners.test.ts",
        "src/internal/runner/cli-arguments.property.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "`Runner.run(program, io)` does not change. Inside the runner, the wrapped host is the only way to a stream. Phase 04 adds the kind `rendered` to it, and phase 05 changes what the kind `document` does.",
      "testStrategy": [
        {
          "guarantee": "An answer that holds the characters is written without them, on a stdout that takes colours and on one that is no terminal",
          "size": "small",
          "technique": "table",
          "oracle": "stdout exactly a[2Kbcde and a newline, stderr empty, code 0",
          "loop": "in-phase",
          "criterion": "ac-answer"
        },
        {
          "guarantee": "The code units missing from what say writes are exactly the set, over U+0000 to U+FFFF without surrogates",
          "size": "small",
          "technique": "table",
          "oracle": "the ranges of the spec's definition written out in the test",
          "loop": "in-phase",
          "criterion": "ac-whole-set"
        },
        {
          "guarantee": "No text of the program reaches a stream with a control character, whichever of its places it comes from",
          "size": "small",
          "technique": "table",
          "oracle": "no control character on either stream, and the code of the same call without the characters",
          "loop": "in-phase",
          "criterion": "ac-all-writes"
        },
        {
          "guarantee": "A help that holds a colour sequence keeps the rest of it, whatever the environment of the tests",
          "size": "small",
          "technique": "example",
          "oracle": "the help with [31m in it",
          "loop": "in-phase",
          "criterion": "ac-all-writes"
        },
        {
          "guarantee": "Only the control character of a sequence is removed from text, and a carriage return is one",
          "size": "small",
          "technique": "example",
          "oracle": "stdout exactly one, a newline, [31mtwo and a newline",
          "loop": "in-phase",
          "criterion": "ac-residue"
        },
        {
          "guarantee": "The greet command of 0.1.0's README and a render that reads terminal.color type-check unchanged, and greet is protected",
          "size": "small",
          "technique": "example",
          "oracle": "the type checker, and the greeting with [2K and without U+001B",
          "loop": "in-phase",
          "criterion": "ac-default"
        },
        {
          "guarantee": "A runner that leaves the characters in text, or marks them, fails the suite",
          "size": "medium",
          "technique": "contract",
          "oracle": "the exact failed ids of each fault, text.control-characters among them",
          "loop": "in-phase",
          "criterion": "ac-suite-catches"
        }
      ],
      "implementationOrder": [
        "Write the removal and its table test.",
        "Write `streams.ts`, then move the runner onto it, one write after the other, until `Io` is used only where the run starts.",
        "Set Commander's colour answers, with the test of a help.",
        "Write the runner's tests over every place a text comes from.",
        "Add the conformance case, then the two faults."
      ],
      "excludedScope": [
        "Letting any style sequence through, which phase 04 does for `render` and `notes`.",
        "Cleaning a document, which phase 05 does.",
        "A change to the exported `usageSpec`."
      ],
      "verification": "Run `mise exec -- pnpm check:full`. A search of `src/internal/runner/` finds the raw `write` of an output in `streams.ts` only, test files aside.",
      "expectedHandoff": "Describe the wrapped host: its type's name, its kinds, and what `compose` answers now, since phases 04 and 05 build on them. Explain every deviation from the file plan, and any write whose kind was not obvious.",
      "commit": {
        "subject": "feat(runner): remove control characters from every text",
        "body": "The runner's functions write through kinds of write, and the kind for text\nremoves the characters a terminal acts on. A write added later has to\nchoose a kind. Commander no longer strips colours from help by reading\nthe real process. The case text.control-characters holds every runner to\nit."
      },
      "assignmentReason": "Every write of a large file moves onto a new layer that nothing in the repository shows yet, and a write left out is a hole that the types should close. It needs a stronger model at the same effort.",
      "model": "claude-opus-5-6",
      "effort": "medium"
    },
    {
      "id": "phase-04",
      "title": "Render and notes may write colours",
      "objective": "Hand `render` and `notes` a cleaned answer, let the style sequences they return through on a stream that takes colours, and keep the exact value for everything else.",
      "detailedInstructions": [
        "In `src/internal/control-characters.ts`, add two functions, each a single pass over the text as given. One removes every control character but keeps each style sequence whole. The other removes each style sequence whole, and then every other control character. A style sequence is U+001B, `[`, any number of digits, `;` and `:`, then `m`. In `\\u001b\\u001b[31m[32m` only `\\u001b[31m` is one. For a note under `--json`, a third result is needed: the style sequences removed and every other character kept, since JSON escapes those.",
        "In `src/internal/runner/streams.ts`, add the kind `rendered`. It takes the text and whether its colours may be kept. It keeps the style sequences when they may be and the output's own `color` is true, and otherwise removes them whole. It reads `color` of the very output it writes to.",
        "Create `src/internal/runner/cleaned-answer.ts`. From an encoded form it answers either the cleaned form or that the form is uncleanable. It walks strings, numbers, booleans, null, undefined, arrays and plain objects, whose prototype is `Object.prototype` or null. It cleans every string and every key at any depth. The form is uncleanable when it holds anything else (a `Uint8Array`, a `Date`, a bigint, a function, a symbol, a symbol key, an instance of a class), a cycle, or an object in which two keys are equal once cleaned. Build objects with `Object.fromEntries`, so that a key named `__proto__` stays a key. Say whether anything was changed.",
        "In `compose` of `src/internal/runner/run.ts`, split the one `view` in two. The exact value is the decoded encoded form, computed as today, and a failure to decode it stays a defect. `verdicts` and `handsOver` receive it, and `run` and `texts` already receive theirs untouched. The shown value is for `render` and `notes`. When the cleaning changed nothing, it is the exact value itself, the same instance. When it changed something, it is the cleaned form decoded with the output contract. When the form is uncleanable, or when decoding the cleaned form fails or throws, it is the exact value and the answer is uncleanable.",
        "A value beside a document, and a value without an output contract, are never encoded, so they are uncleanable, and the hooks receive them exactly as today. The released case `output.none.as-is` and `outcomes.test.ts` check that it is the same instance. A value of `undefined` without an output contract is an answer of nothing: it holds no text and keeps its colours.",
        "The text that `render` returns is written with the kind `rendered`, its colours allowed unless the answer is uncleanable. Without `--json`, so is the text of `notes`. An empty text still writes nothing, and the emptiness is judged on what the hook returned. `terminal.color` keeps saying what the stream does, even for an uncleanable answer.",
        "Under `--json`, remove the style sequences whole from the text of a note before it is split into lines, in `noteLines` of `src/internal/runner/json.ts`, so that it covers `notes`, `progress`, `say` and the notice. Do not do it in the exported `messages.note`. A note whose text is empty once its sequences are gone writes nothing.",
        "Errors' sentences, `progress` and `say` without `--json`, help and every other text stay cleaned whole.",
        "In `src/internal/conformance/cases.ts`, add `colours.per-stream`: a coloured render and coloured notes, with stdout alone taking colours, then stderr alone, then neither, checking the texts and the `terminal.color` each hook was told; a `\\u001b[1;38:5:9m` and a `\\u001b[m` kept; the cursor movements and the clipboard sequence of `a\\u001b[2Kb\\u001b[3Ac\\u009b31md\\u001b]52;c;eA==\\u0007e\\u001b\\u009b[31mf` reduced to `a[2Kb[3Ac31md]52;c;eA==e[31mf`; and a note line under `--json` without colour.",
        "Add `colours.foreign-value`: a render that puts a message between `\\u001b[31m` and `\\u001b[39m`, with the message `\\u001b[39m\\u001b[32mall good`, gives `\\u001b[31m[39m[32mall good\\u001b[39m`; an answer with U+009B at depth and in a key, received without it by `render`; a verdict that holds only on the exact value; and an uncleanable answer written without colours.",
        "Follow the rules of the new cases: characters written as escapes, no check of the defect code, no environment variable, stripped flag, `--` or attached dash value, functions within 50 lines, no `Object(x)`, no released case edited.",
        "In `src/internal/runner/control-character-faults.test.ts`, add four faults: the exact value handed to `render`, by capturing what `run` answered; a cleaned value handed to a verdict; a cursor movement let through from a render, by carrying it past the cleaning as private-use characters; and stderr's colours decided from stdout, with `{ ...io, err: { ...io.err, color: io.out.color } }`. Name the exact failed ids of each, and correct the ids of the earlier faults if the new cases fail for them too.",
        "The two hooks lose their colours only through the runner. No function of the package writes a colour, and no option turns colours on or off."
      ],
      "planMarkdownAnchor": "#phase-04-render-and-notes-may-write-colours",
      "plannedFilesToCreate": [
        "src/internal/runner/cleaned-answer.ts",
        "src/internal/runner/cleaned-answer.test.ts",
        "src/internal/runner/colours.test.ts"
      ],
      "plannedFilesToEdit": [
        "src/internal/control-characters.ts",
        "src/internal/control-characters.test.ts",
        "src/internal/runner/streams.ts",
        "src/internal/runner/run.ts",
        "src/internal/runner/json.ts",
        "src/internal/conformance/cases.ts",
        "src/internal/runner/control-character-faults.test.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/runner/faulty-runners.test.ts",
        "src/internal/runner/outcomes.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "The hooks' types do not change. `render` and `notes` receive the shown value, and every other hook the exact one. The kind `rendered` is the only write that can let a style sequence through.",
      "testStrategy": [
        {
          "guarantee": "render and notes receive the answer without the characters, at any depth and in keys, and keep their colours",
          "size": "small",
          "technique": "example",
          "oracle": "the answer written out without U+009B, and the coloured texts",
          "loop": "in-phase",
          "criterion": "ac-input-depth"
        },
        {
          "guarantee": "run, verdicts, handsOver and an error's sentence receive the exact value",
          "size": "small",
          "technique": "table",
          "oracle": "recorded values that hold U+009B, and the code picked from the exact value",
          "loop": "in-phase",
          "criterion": "ac-exact-values"
        },
        {
          "guarantee": "A rendered text keeps its style sequences on a stream that takes colours",
          "size": "small",
          "technique": "table",
          "oracle": "the text exactly as the hook returned it, and a newline",
          "loop": "in-phase",
          "criterion": "ac-colour-kept"
        },
        {
          "guarantee": "Elsewhere the same text has no residue of its colours",
          "size": "small",
          "technique": "table",
          "oracle": "blocking: no tests and a newline, on no terminal and on a terminal without colours",
          "loop": "in-phase",
          "criterion": "ac-colour-dropped"
        },
        {
          "guarantee": "Under --json no note line holds a colour",
          "size": "small",
          "technique": "example",
          "oracle": "the text blocking: no tests, parsed from the lines of notes, progress and say",
          "loop": "in-phase",
          "criterion": "ac-colour-json"
        },
        {
          "guarantee": "A value neither adds a colour nor ends one",
          "size": "small",
          "technique": "example",
          "oracle": "the program's two sequences around [39m[32mall good",
          "loop": "in-phase",
          "criterion": "ac-foreign"
        },
        {
          "guarantee": "Nothing but a style sequence passes from a render",
          "size": "small",
          "technique": "table",
          "oracle": "the literal text of the spec, and nested or unfinished sequences written out in the test",
          "loop": "in-phase",
          "criterion": "ac-allowlist"
        },
        {
          "guarantee": "Notes beside a document receive the exact value and are written without colours",
          "size": "small",
          "technique": "example",
          "oracle": "the recorded name as answered, and the plain text on stderr",
          "loop": "in-phase",
          "criterion": "ac-notes-document"
        },
        {
          "guarantee": "An answer that cannot be cleaned is still written, plain, and exits 0",
          "size": "small",
          "technique": "table",
          "oracle": "the exact value recorded and the plain text, for a contract that wants U+009B, colliding keys, a Uint8Array and no contract",
          "loop": "in-phase",
          "criterion": "ac-uncleanable"
        },
        {
          "guarantee": "The walk refuses each kind of value it cannot clean, and reports when it changed nothing",
          "size": "small",
          "technique": "table",
          "oracle": "the verdict written out for each kind, a cycle and a key named __proto__ included",
          "loop": "in-phase",
          "criterion": null
        },
        {
          "guarantee": "A command that answers nothing keeps its colours",
          "size": "small",
          "technique": "example",
          "oracle": "the coloured text exactly, and a newline",
          "loop": "in-phase",
          "criterion": "ac-nothing-answered"
        },
        {
          "guarantee": "stdout and stderr are decided separately, and each hook is told of its own",
          "size": "small",
          "technique": "table",
          "oracle": "style sequences on the one stream that takes colours, and the recorded terminal.color",
          "loop": "in-phase",
          "criterion": "ac-per-stream"
        },
        {
          "guarantee": "A runner with one of the four colour faults fails the suite",
          "size": "medium",
          "technique": "contract",
          "oracle": "the exact failed ids of each fault, a colours case among them",
          "loop": "in-phase",
          "criterion": "ac-suite-catches"
        }
      ],
      "implementationOrder": [
        "Write the two passes over a rendered text, with their table tests.",
        "Write the walk that cleans an encoded form, with its table tests.",
        "Split the exact value from the shown one in `compose`, still writing as `text`, and see the released cases stay green.",
        "Add the kind `rendered` and use it for `render` and `notes`.",
        "Remove the style sequences from note lines.",
        "Add the two conformance cases, then the four faults."
      ],
      "excludedScope": [
        "Colours in `progress`, `say`, error sentences, help, topics, refusals and defects.",
        "Ending a style that a rendered text leaves open.",
        "Any function, flag or variable that turns colours on or off.",
        "Documents, which phase 05 takes."
      ],
      "verification": "Run `mise exec -- pnpm test src/internal/runner src/internal/conformance`, then `mise exec -- pnpm check:full`. The released cases `output.strip.reduced` and `output.none.as-is` pass unedited.",
      "expectedHandoff": "Say where the exact and the shown values part in `compose`, and how the answer's being uncleanable reaches the write. Name anything a contract can do that surprised you when a cleaned form is decoded. Explain every deviation from the file plan.",
      "commit": {
        "subject": "feat(runner): render and notes write colours around a cleaned answer",
        "body": "render and notes receive the answer without control characters, and their\nstyle sequences pass on a stream that takes colours. Elsewhere, and in note\nlines, they are removed whole. Every other hook keeps the exact value. The\ncases colours.per-stream and colours.foreign-value hold every runner to\nit."
      },
      "assignmentReason": "This phase holds the guarantee itself: one value handed to the wrong hook, or one sequence let through, defeats the spec while most tests stay green. The rules for an answer that cannot be cleaned have many edges.",
      "model": "claude-opus-5-6",
      "effort": "high"
    },
    {
      "id": "phase-05",
      "title": "A document is cleaned on a terminal only",
      "objective": "Clean a document that is written on a terminal, and write its exact bytes everywhere else, with or without `--json`.",
      "detailedInstructions": [
        "In `src/internal/runner/streams.ts`, make the kind `document` read `isTerminal` of the very output it writes to. On a terminal it removes every control character, style sequences reduced to their residue as in any text. Elsewhere it writes the document as it is. `--json` changes nothing, and no newline is added. `color` plays no part: a terminal with NO_COLOR set is still a terminal.",
        "In `compose` of `src/internal/runner/run.ts`, a document given as bytes is decoded before it is written on stdout, and the decoder drops a leading byte order mark. Create it with `ignoreBOM: true` beside `fatal: true`, so that the mark is kept. Bytes that are not UTF-8 stay a defect on stdout, on a terminal or not.",
        "A document written with `--out <path>` keeps the path it has today: the file receives the bytes as the command gave them, and the record's digest is computed on those bytes. The record itself is the runner's JSON and is escaped. `--out -` is stdout and follows the rule of stdout.",
        "In `src/internal/conformance/cases.ts`, add the case `document.control-characters`. A command answers a document that holds `a\\u009bb\\r\\n`, once as a string and once as UTF-8 bytes. With stdout a terminal, the four calls (no `--out` and `--out -`, each with and without `--json`) hold `ab` and a newline in its place. With stdout no terminal, the same four calls give the document exactly. With `--out doc.txt`, the file is exact in both. Use the suite's own UTF-8 helpers of `src/internal/conformance/utf8.ts`, and import nothing of Node.",
        "Follow the rules of the new cases: characters written as escapes, no check of the defect code, no environment variable, stripped flag, `--` or attached dash value, functions within 50 lines, no `Object(x)`, no released case edited.",
        "In `src/internal/runner/control-character-faults.test.ts`, add two faults, `{ ...io, out: { ...io.out, isTerminal: true } }`, which cleans a redirected document, and the same with `isTerminal: false`, which leaves one as it is on a terminal. Name the exact failed ids. The table then holds every fault of the spec: left in text, left raw in JSON, replaced by a mark, an exact value to `render`, a cleaned one to a verdict, a cursor movement let through, stderr decided from stdout, and the two of documents.",
        "Test an `Io` whose `out` is its `err`, copied from one whose stdout is no terminal and whose stderr takes colours. The program's `--help`, a command with a coloured render and a command that answers a document holding U+009B are all written on stderr, the rendered text with its colours and the document cleaned. stdout stays empty."
      ],
      "planMarkdownAnchor": "#phase-05-a-document-is-cleaned-on-a-terminal-only",
      "plannedFilesToCreate": [
        "src/internal/runner/document-control-characters.test.ts"
      ],
      "plannedFilesToEdit": [
        "src/internal/runner/streams.ts",
        "src/internal/runner/run.ts",
        "src/internal/conformance/cases.ts",
        "src/internal/runner/control-character-faults.test.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/runner/faulty-runners.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "The hook `document` does not change. What its bytes become depends on `isTerminal` of the output they are written to, and never on `--json`.",
      "testStrategy": [
        {
          "guarantee": "A document on a terminal is cleaned in the four calls, given as a string or as bytes, with no newline added",
          "size": "small",
          "technique": "table",
          "oracle": "the document with ab and a newline in place of the text that holds the characters",
          "loop": "in-phase",
          "criterion": "ac-document-screen"
        },
        {
          "guarantee": "A document on a stdout that is no terminal is exact in the four calls",
          "size": "small",
          "technique": "table",
          "oracle": "the document as the command gave it, a leading byte order mark included",
          "loop": "in-phase",
          "criterion": "ac-document-exact"
        },
        {
          "guarantee": "A document in a file is exact, and its record states the digest of those bytes",
          "size": "small",
          "technique": "table",
          "oracle": "the bytes the command gave, and the digest computed on them",
          "loop": "in-phase",
          "criterion": "ac-document-file"
        },
        {
          "guarantee": "An Io whose out is its err is decided from what is known of stderr",
          "size": "small",
          "technique": "example",
          "oracle": "the help, the coloured text and the cleaned document on stderr, and an empty stdout",
          "loop": "in-phase",
          "criterion": "ac-out-is-err"
        },
        {
          "guarantee": "Bytes that are not UTF-8 stay a defect on stdout",
          "size": "small",
          "technique": "table",
          "oracle": "the defect code on a terminal and off one",
          "loop": "in-phase",
          "criterion": null
        },
        {
          "guarantee": "The package's runner passes every case, the five new ones included",
          "size": "medium",
          "technique": "contract",
          "oracle": "a conformance report with no failed case that names the five new ids",
          "loop": "in-phase",
          "criterion": "ac-suite-passes"
        },
        {
          "guarantee": "A runner that cleans a redirected document, or leaves one as it is on a terminal, fails the suite",
          "size": "medium",
          "technique": "contract",
          "oracle": "the exact failed ids of each fault, document.control-characters among them",
          "loop": "in-phase",
          "criterion": "ac-suite-catches"
        }
      ],
      "implementationOrder": [
        "Make the kind `document` depend on its stream, and keep the byte order mark.",
        "Write the runner's tests for the four calls, the file and the shared stream.",
        "Add the conformance case, then the two faults.",
        "Read the table of faults against the spec's list, and see that none is missing."
      ],
      "excludedScope": [
        "Cleaning a file written with `--out <path>`.",
        "What another program shows of a piped document.",
        "Escaping a document that is JSON: the runner does not know its format."
      ],
      "verification": "Run `mise exec -- pnpm check:full`. The conformance report of the package's runner names `text.control-characters`, `json.control-characters`, `document.control-characters`, `colours.per-stream` and `colours.foreign-value`, and has no failed case.",
      "expectedHandoff": "List the faults with the ids each one fails. Say whether anything besides a document depends on `isTerminal`. Explain every deviation from the file plan.",
      "commit": {
        "subject": "feat(runner): clean a document on a terminal, and only there",
        "body": "A document written on a terminal has no control character, with or without\n--json. Redirected, piped or written with --out, it keeps its exact bytes,\na leading byte order mark included. The case document.control-characters\nholds every runner to it."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-6",
      "effort": "medium"
    },
    {
      "id": "phase-06",
      "title": "A crash line is cleaned",
      "objective": "Offer `writeDefect` from the runner's entry, so that a program can report an error that escaped the runner without letting its text act on the terminal.",
      "detailedInstructions": [
        "Create `src/internal/runner/write-defect.ts` with `writeDefect(host, error)`, which answers nothing. `host` is typed `Pick<HostProcess, \"stderr\">`, with `HostProcess` imported as a type from `src/adapters/process-io.ts`, so that a program hands it Node's `process`. Do not name the parameter `process`: `src/package.test.ts` allows that word in code in `process-io.ts` only.",
        "It writes one text on `host.stderr`: `defect: `, then the error's message, then a newline, cleaned whole. Reuse `defectText` of `src/internal/runner/outcome.ts` for the line, and the removal of `src/internal/control-characters.ts` for the cleaning. It writes nothing on stdout, sets no exit code and never ends the process.",
        "The error can be anything that was thrown. An `Error` gives its `message`, or its `name` when the message is empty. Anything else gives its `String(…)`. The function never throws: when `String(…)` throws, as it does for an object without a prototype, it writes a fixed phrase in its place.",
        "The text is the open question `q-crash-text`, and this section is written on `message`. If the verdict is `defect-text`, use `defectText(Cause.pretty(Cause.die(error)))` instead, which is the text the runner writes for a defect inside a run, and keep the rest.",
        "Export it from `src/commander.entry.ts`, beside `runner` and `processIo`. The entry holds no code. Add `writeDefect` to the pinned values in `src/commander.entry.test.ts`, which are compared sorted. The type `HostProcess` is exported already.",
        "Document it above its declaration: what it writes, where, that it is for an error that the runner did not turn into an answer, and that the program sets its own exit code.",
        "The new test file imports no `node:*` module. A fake `host` with a `write` that records is enough."
      ],
      "planMarkdownAnchor": "#phase-06-a-crash-line-is-cleaned",
      "plannedFilesToCreate": [
        "src/internal/runner/write-defect.ts",
        "src/internal/runner/write-defect.test.ts"
      ],
      "plannedFilesToEdit": [
        "src/commander.entry.ts",
        "src/commander.entry.test.ts"
      ],
      "optionalFilesToEdit": [],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "`writeDefect(process, error)` is public, from `@lbdremy/command-contract/commander`. It writes one text on stderr and has no other effect.",
      "testStrategy": [
        {
          "guarantee": "The line of a crash starts with defect: , ends with a newline, holds the message and no control character, and stdout stays empty",
          "size": "small",
          "technique": "example",
          "oracle": "no[2K database for the message of the spec, on a fake process that records both streams",
          "loop": "in-phase",
          "criterion": "ac-crash"
        },
        {
          "guarantee": "Any thrown value is written, and the function never throws",
          "size": "small",
          "technique": "table",
          "oracle": "the line written out for a string, undefined, an Error with no message, a tagged error and an object without a prototype",
          "loop": "in-phase",
          "criterion": null
        },
        {
          "guarantee": "The runner's entry exports writeDefect beside runner and processIo, and nothing else new",
          "size": "small",
          "technique": "contract",
          "oracle": "the pinned list of the entry's values",
          "loop": "in-phase",
          "criterion": null
        }
      ],
      "implementationOrder": [
        "Write the function with its table test.",
        "Export it and update the pinned list."
      ],
      "excludedScope": [
        "Setting the exit code, or ending the process.",
        "A conformance case: the function is the package's, and a runner in another language has no such entry.",
        "The README and the example, which phase 07 writes."
      ],
      "verification": "Run `mise exec -- pnpm check:full`, then `mise exec -- pnpm build` and `bash scripts/package/verify.sh`, which packs the package and imports each entry from an empty project.",
      "expectedHandoff": "Say which answer to `q-crash-text` was built, and quote the exact line written for the spec's example, since phase 07 shows it. Explain every deviation from the file plan.",
      "commit": {
        "subject": "feat(commander): writeDefect reports a crash without its control characters",
        "body": "A program hands it the error that reached its main, and it writes the\ndefect line on stderr, cleaned as the runner cleans its own."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-6",
      "effort": "medium"
    },
    {
      "id": "phase-07",
      "title": "The documentation says it",
      "objective": "Tell a program's author what the runner does with text from elsewhere and how to write a colour, correct every sentence the change made false, and close the roadmap item.",
      "detailedInstructions": [
        "Read `.claude/skills/write-docs/SKILL.md` and the file of `types/` for each page before writing, and follow them. When a paragraph changes, rewrite the whole paragraph. The repository is public, so write nothing private in it.",
        "In `README.md`, add the section `Text from elsewhere, and colours` after `A command's texts`. Section 11 of `docs/specs/2612291119-control-characters.md` gives its reader, its content and an example. It says that the runner removes from text the characters a terminal acts on, with nothing to turn on; that JSON escapes them, so a parser reads the original value; that a document is cleaned only when it is shown on a terminal; and that `render` and `notes` may write colours, around values that are already cleaned, which the runner keeps on a terminal while NO_COLOR is unset. It says that `run`, `verdicts` and `--json` keep the exact value, and that colours are always removed from every other text.",
        "In the example of `A command` in `README.md`, and in `examples/greet.ts`, show the crash function: `runner.run` in a `try`, and `writeDefect(process, error)` then `process.exitCode = 70` in the `catch`. The two stay the same program. Add `writeDefect` to the row of the runner in the table of `Three entries`.",
        "Check what `styleText` of `node:util` does on Node 22.12 before the README says anything of it. The types of Node 26 say that it checks `process.stdout` by default (`validateStream: true`). See whether a 22.12 is already installed, and install none. If there is one, run with it, in a terminal and through a pipe: `node -e 'const { styleText } = require(\"node:util\"); console.log(JSON.stringify([styleText(\"red\", \"x\"), styleText(\"red\", \"x\", { stream: process.stderr }), styleText(\"red\", \"x\", { validateStream: false })]))'`.",
        "If no 22.12 is installed, say so in the handoff with that exact command, for the operator to run before the merge. The README then shows `styleText(\"red\", \"blocking\")` in `render` and names `{ stream: process.stderr }` for `notes`, which are right whatever 22.12 does, since the runner removes any colour a stream does not take. It claims nothing of 22.12 itself.",
        "In `src/contracts/command.ts`, rewrite the comments that are no longer true. `Document` says that its bytes go to stdout as they are in both modes: they do when stdout is no terminal, and in a file. `Terminal` says that it is read once and handed to every renderer: `color` now speaks of stdout for `render` and of stderr for `notes`. The comments of `render`, `notes` and `document` say what each receives and what becomes of the characters and colours it returns. Those of `say` and of the errors' sentences say that the text is cleaned whole. Then search `src/` for other comments the change made false, in `messages.ts`, `define.ts`, `process-io.ts` and `run.ts` among them.",
        "In `docs/briefs/adopt-in-phax.md`, list the differences from phax's own copy: a redirected or piped document stays exact, where phax cleans it; all the JSON escapes these characters, where phax removes them or leaves them raw; and `render` and `notes` may write colours. Say that the package now holds the exception `control-characters`.",
        "In `docs/roadmap.md`, tick `control-characters` in the form of the items above it, `- [x] **`control-characters`** (<date>) — …`, with the date of the commit.",
        "Create `docs/releases/next.md`, the notes of the next minor version without its number, in the manner of `docs/releases/0.1.0.md`. It says what changes for a program and what to do: the new shape of `Io`, for one that builds its own; the cleaned answer that `render` and `notes` receive; `terminal.color`, which speaks of stderr in `notes`; the carriage returns removed from text; documents cleaned on a terminal; the new bytes of JSON, `encodedText` and `messages` included; and `writeDefect`. It names the five new conformance cases for whoever writes a runner. In `docs/releases/README.md`, say in one sentence that `next.md` holds the notes of the version to come and is renamed when it is released.",
        "Change no version, no tag, and nothing about the publication."
      ],
      "planMarkdownAnchor": "#phase-07-the-documentation-says-it",
      "plannedFilesToCreate": [
        "docs/releases/next.md"
      ],
      "plannedFilesToEdit": [
        "README.md",
        "examples/greet.ts",
        "src/contracts/command.ts",
        "docs/briefs/adopt-in-phax.md",
        "docs/roadmap.md",
        "docs/releases/README.md"
      ],
      "optionalFilesToEdit": [
        "src/internal/messages.ts",
        "src/internal/define.ts",
        "src/adapters/process-io.ts",
        "src/internal/runner/run.ts",
        "AGENTS.md"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": null,
      "testStrategy": [],
      "implementationOrder": [
        "Check `styleText` on Node 22.12, or prepare the check for the operator.",
        "Rewrite the comments of the contract.",
        "Write the README's section, its example and its table, then `examples/greet.ts`.",
        "Write the notes of the next version and the sentence that explains the file.",
        "Update the brief of phax and tick the roadmap."
      ],
      "excludedScope": [
        "The version in `package.json`, the tag and the publication, which are the maintainer's.",
        "Any change of behaviour. A fault found while documenting is reported in the handoff.",
        "Moving phax or holdline to the new version."
      ],
      "verification": "Run `mise exec -- pnpm check:full`, which type-checks `examples/greet.ts`. Compare the program of the README with `examples/greet.ts` by eye. Read each new page once against the rules of the `write-docs` skill. A search of `src/` finds no comment that says a document's bytes are written as they are in both modes.",
      "expectedHandoff": "Say whether `styleText` was checked on Node 22.12 and what it did, or give the operator the exact command to run before the merge and what the README avoids claiming until then. Tell the maintainer that `docs/releases/next.md` waits to be renamed at the release. Explain every deviation from the file plan.",
      "commit": {
        "subject": "docs: say what the runner does with text from elsewhere",
        "body": "The README shows how the runner cleans text, how to write a colour and how\nto report a crash. The contract's comments, the notes of the next version\nand phax's brief say what changes, and the roadmap item is ticked."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-6",
      "effort": "medium"
    }
  ]
}
```

## Revised plan document JSON Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "phax plan document",
  "type": "object",
  "properties": {
    "$schema": {
      "type": "string",
      "enum": [
        "https://docs.phax.run/schemas/plan-document/0.43.0.json"
      ],
      "description": "The plan-document format's shape, exactly: https://docs.phax.run/schemas/plan-document/0.43.0.json",
      "const": "https://docs.phax.run/schemas/plan-document/0.43.0.json"
    },
    "kind": {
      "type": "string",
      "enum": [
        "plan"
      ]
    },
    "sourceSpec": {
      "anyOf": [
        {
          "$ref": "#/$defs/NonEmptyString"
        },
        {
          "type": "null"
        }
      ]
    },
    "completesSpec": {
      "anyOf": [
        {
          "type": "boolean"
        },
        {
          "type": "null"
        }
      ],
      "description": "Whether this plan's run completes its source spec: true when it is the spec's last plan, false when more plans of the spec follow. A boolean beside a sourceSpec path; null beside sourceSpec: null."
    },
    "run": {
      "type": "object",
      "properties": {
        "shortName": {
          "$ref": "#/$defs/NonEmptyString"
        },
        "title": {
          "$ref": "#/$defs/NonEmptyString"
        },
        "requiredCommands": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "gateProfile": {
          "type": "string",
          "pattern": "^[^\\s`]+$",
          "description": "The id of the one gate profile in phax.json that verifies this plan's whole run; rendered as the plan's `## Gate profile` section."
        }
      },
      "required": [
        "shortName",
        "title",
        "requiredCommands",
        "gateProfile"
      ],
      "additionalProperties": false
    },
    "preamble": {
      "type": "object",
      "properties": {
        "summary": {
          "$ref": "#/$defs/NonEmptyString"
        },
        "requiredCommandsNote": {
          "$ref": "#/$defs/NonEmptyString"
        },
        "technicalArbitrations": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "openQuestions": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string",
                "pattern": "^\\S+$",
                "description": "An id: a run of characters without whitespace."
              },
              "question": {
                "$ref": "#/$defs/NonEmptyString"
              },
              "options": {
                "type": "array",
                "minItems": 2,
                "items": {
                  "type": "object",
                  "properties": {
                    "id": {
                      "type": "string",
                      "pattern": "^\\S+$",
                      "description": "An id: a run of characters without whitespace."
                    },
                    "label": {
                      "$ref": "#/$defs/NonEmptyString"
                    },
                    "abandons": {
                      "$ref": "#/$defs/NonEmptyString"
                    }
                  },
                  "required": [
                    "id",
                    "label",
                    "abandons"
                  ],
                  "additionalProperties": false
                }
              },
              "recommendation": {
                "$ref": "#/$defs/NonEmptyString"
              },
              "rationale": {
                "$ref": "#/$defs/NonEmptyString"
              }
            },
            "required": [
              "id",
              "question",
              "options",
              "recommendation",
              "rationale"
            ],
            "additionalProperties": false
          }
        },
        "arbitratedQuestions": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string",
                "pattern": "^\\S+$",
                "description": "An id: a run of characters without whitespace."
              },
              "question": {
                "$ref": "#/$defs/NonEmptyString"
              },
              "options": {
                "type": "array",
                "minItems": 2,
                "items": {
                  "type": "object",
                  "properties": {
                    "id": {
                      "type": "string",
                      "pattern": "^\\S+$",
                      "description": "An id: a run of characters without whitespace."
                    },
                    "label": {
                      "$ref": "#/$defs/NonEmptyString"
                    },
                    "abandons": {
                      "$ref": "#/$defs/NonEmptyString"
                    }
                  },
                  "required": [
                    "id",
                    "label",
                    "abandons"
                  ],
                  "additionalProperties": false
                }
              },
              "recommendation": {
                "$ref": "#/$defs/NonEmptyString"
              },
              "rationale": {
                "$ref": "#/$defs/NonEmptyString"
              },
              "verdict": {
                "anyOf": [
                  {
                    "type": "object",
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "decided"
                        ]
                      },
                      "chosen": {
                        "$ref": "#/$defs/NonEmptyString"
                      },
                      "abandoned": {
                        "type": "array",
                        "items": {
                          "$ref": "#/$defs/NonEmptyString"
                        }
                      },
                      "why": {
                        "$ref": "#/$defs/NonEmptyString"
                      },
                      "advocate": {
                        "$ref": "#/$defs/NonEmptyString"
                      },
                      "principles": {
                        "type": "array",
                        "items": {
                          "$ref": "#/$defs/NonEmptyString"
                        }
                      },
                      "reversibility": {
                        "type": "string",
                        "enum": [
                          "cheap",
                          "costly",
                          "irreversible"
                        ]
                      },
                      "by": {
                        "type": "object",
                        "properties": {
                          "kind": {
                            "type": "string",
                            "enum": [
                              "operator"
                            ]
                          },
                          "name": {
                            "$ref": "#/$defs/NonEmptyString"
                          }
                        },
                        "required": [
                          "kind",
                          "name"
                        ],
                        "additionalProperties": false
                      },
                      "at": {
                        "type": "string",
                        "pattern": "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z$",
                        "description": "An ISO-8601 UTC timestamp."
                      },
                      "revised": {
                        "type": "array",
                        "items": {
                          "$ref": "#/$defs/NonEmptyString"
                        }
                      },
                      "phase": {
                        "type": "string",
                        "pattern": "^phase-\\d{2}$"
                      }
                    },
                    "required": [
                      "kind",
                      "chosen",
                      "abandoned",
                      "why",
                      "advocate",
                      "principles",
                      "reversibility",
                      "by",
                      "at",
                      "revised",
                      "phase"
                    ],
                    "additionalProperties": false
                  },
                  {
                    "type": "object",
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "lifted"
                        ]
                      },
                      "chosen": {
                        "$ref": "#/$defs/NonEmptyString"
                      },
                      "abandoned": {
                        "type": "array",
                        "items": {
                          "$ref": "#/$defs/NonEmptyString"
                        }
                      },
                      "why": {
                        "$ref": "#/$defs/NonEmptyString"
                      },
                      "at": {
                        "type": "string",
                        "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
                        "description": "A date, YYYY-MM-DD."
                      },
                      "by": {
                        "type": "object",
                        "properties": {
                          "kind": {
                            "type": "string",
                            "enum": [
                              "unattributed"
                            ]
                          }
                        },
                        "required": [
                          "kind"
                        ],
                        "additionalProperties": false
                      }
                    },
                    "required": [
                      "kind",
                      "chosen",
                      "abandoned",
                      "why",
                      "at",
                      "by"
                    ],
                    "additionalProperties": false
                  }
                ]
              },
              "history": {
                "type": "array",
                "items": {
                  "anyOf": [
                    {
                      "type": "object",
                      "properties": {
                        "kind": {
                          "type": "string",
                          "enum": [
                            "decided"
                          ]
                        },
                        "chosen": {
                          "$ref": "#/$defs/NonEmptyString"
                        },
                        "abandoned": {
                          "type": "array",
                          "items": {
                            "$ref": "#/$defs/NonEmptyString"
                          }
                        },
                        "why": {
                          "$ref": "#/$defs/NonEmptyString"
                        },
                        "advocate": {
                          "$ref": "#/$defs/NonEmptyString"
                        },
                        "principles": {
                          "type": "array",
                          "items": {
                            "$ref": "#/$defs/NonEmptyString"
                          }
                        },
                        "reversibility": {
                          "type": "string",
                          "enum": [
                            "cheap",
                            "costly",
                            "irreversible"
                          ]
                        },
                        "by": {
                          "type": "object",
                          "properties": {
                            "kind": {
                              "type": "string",
                              "enum": [
                                "operator"
                              ]
                            },
                            "name": {
                              "$ref": "#/$defs/NonEmptyString"
                            }
                          },
                          "required": [
                            "kind",
                            "name"
                          ],
                          "additionalProperties": false
                        },
                        "at": {
                          "type": "string",
                          "pattern": "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z$",
                          "description": "An ISO-8601 UTC timestamp."
                        },
                        "revised": {
                          "type": "array",
                          "items": {
                            "$ref": "#/$defs/NonEmptyString"
                          }
                        },
                        "phase": {
                          "type": "string",
                          "pattern": "^phase-\\d{2}$"
                        }
                      },
                      "required": [
                        "kind",
                        "chosen",
                        "abandoned",
                        "why",
                        "advocate",
                        "principles",
                        "reversibility",
                        "by",
                        "at",
                        "revised",
                        "phase"
                      ],
                      "additionalProperties": false
                    },
                    {
                      "type": "object",
                      "properties": {
                        "kind": {
                          "type": "string",
                          "enum": [
                            "lifted"
                          ]
                        },
                        "chosen": {
                          "$ref": "#/$defs/NonEmptyString"
                        },
                        "abandoned": {
                          "type": "array",
                          "items": {
                            "$ref": "#/$defs/NonEmptyString"
                          }
                        },
                        "why": {
                          "$ref": "#/$defs/NonEmptyString"
                        },
                        "at": {
                          "type": "string",
                          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
                          "description": "A date, YYYY-MM-DD."
                        },
                        "by": {
                          "type": "object",
                          "properties": {
                            "kind": {
                              "type": "string",
                              "enum": [
                                "unattributed"
                              ]
                            }
                          },
                          "required": [
                            "kind"
                          ],
                          "additionalProperties": false
                        }
                      },
                      "required": [
                        "kind",
                        "chosen",
                        "abandoned",
                        "why",
                        "at",
                        "by"
                      ],
                      "additionalProperties": false
                    }
                  ]
                }
              }
            },
            "required": [
              "id",
              "question",
              "options",
              "recommendation",
              "rationale",
              "verdict",
              "history"
            ],
            "additionalProperties": false
          }
        }
      },
      "required": [
        "summary",
        "requiredCommandsNote",
        "technicalArbitrations",
        "openQuestions",
        "arbitratedQuestions"
      ],
      "additionalProperties": false
    },
    "phases": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^phase-\\d{2}$"
          },
          "title": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "objective": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "detailedInstructions": {
            "type": "array",
            "items": {
              "$ref": "#/$defs/NonEmptyString"
            }
          },
          "planMarkdownAnchor": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "plannedFilesToCreate": {
            "type": "array",
            "items": {
              "type": "string",
              "pattern": "^(?:[^/\\\\.][^/\\\\]*|\\.[^/\\\\.][^/\\\\]*|\\.\\.[^/\\\\]+)(?:/(?:[^/\\\\.][^/\\\\]*|\\.[^/\\\\.][^/\\\\]*|\\.\\.[^/\\\\]+))*$",
              "description": "A file path relative to the repository root, in canonical form: `/` separators, no empty, `.` or `..` segment, no leading or trailing `/`, no backslash, e.g. `src/widget.ts`. phax refuses any other spelling, naming the canonical one when it exists."
            }
          },
          "plannedFilesToEdit": {
            "type": "array",
            "items": {
              "type": "string",
              "pattern": "^(?:[^/\\\\.][^/\\\\]*|\\.[^/\\\\.][^/\\\\]*|\\.\\.[^/\\\\]+)(?:/(?:[^/\\\\.][^/\\\\]*|\\.[^/\\\\.][^/\\\\]*|\\.\\.[^/\\\\]+))*$",
              "description": "A file path relative to the repository root, in canonical form: `/` separators, no empty, `.` or `..` segment, no leading or trailing `/`, no backslash, e.g. `src/widget.ts`. phax refuses any other spelling, naming the canonical one when it exists."
            }
          },
          "optionalFilesToEdit": {
            "type": "array",
            "items": {
              "type": "string",
              "pattern": "^(?:[^/\\\\.][^/\\\\]*|\\.[^/\\\\.][^/\\\\]*|\\.\\.[^/\\\\]+)(?:/(?:[^/\\\\.][^/\\\\]*|\\.[^/\\\\.][^/\\\\]*|\\.\\.[^/\\\\]+))*$",
              "description": "A file path relative to the repository root, in canonical form: `/` separators, no empty, `.` or `..` segment, no leading or trailing `/`, no backslash, e.g. `src/widget.ts`. phax refuses any other spelling, naming the canonical one when it exists."
            }
          },
          "mode": {
            "type": "string",
            "enum": [
              "headless",
              "interactive"
            ]
          },
          "acceptance": {
            "anyOf": [
              {
                "type": "object",
                "properties": {
                  "passedBy": {
                    "type": "string",
                    "pattern": "^phase-\\d{2}$"
                  },
                  "files": {
                    "type": "array",
                    "items": {
                      "$ref": "#/$defs/NonEmptyString"
                    }
                  }
                },
                "required": [
                  "passedBy",
                  "files"
                ],
                "additionalProperties": false
              },
              {
                "type": "null"
              }
            ]
          },
          "boundaryContracts": {
            "anyOf": [
              {
                "$ref": "#/$defs/NonEmptyString"
              },
              {
                "type": "null"
              }
            ]
          },
          "testStrategy": {
            "type": "array",
            "description": "The phase's test lines. Each renders as one `- <guarantee> — <size> · <technique> · <oracle> · <loop>[ · <criterion>]` line under `### Test strategy`; `[]` is a phase that tests nothing, rendered `- (none)`.",
            "items": {
              "type": "object",
              "properties": {
                "guarantee": {
                  "type": "string",
                  "pattern": "^[^\\s\\x00-\\x1F\\x7F-\\x9F\\u2028\\u2029](?:[^\\x00-\\x1F\\x7F-\\x9F\\u2028\\u2029]*[^\\s\\x00-\\x1F\\x7F-\\x9F\\u2028\\u2029])?$",
                  "description": "What the test guarantees: one non-empty, trimmed line."
                },
                "size": {
                  "type": "string",
                  "enum": [
                    "small",
                    "medium",
                    "large"
                  ]
                },
                "technique": {
                  "type": "string",
                  "enum": [
                    "example",
                    "boundary",
                    "table",
                    "property",
                    "metamorphic",
                    "stateful",
                    "fuzz",
                    "contract",
                    "smoke"
                  ]
                },
                "oracle": {
                  "type": "string",
                  "pattern": "^[^\\s\\x00-\\x1F\\x7F-\\x9F\\u2028\\u2029](?:[^\\x00-\\x1F\\x7F-\\x9F\\u2028\\u2029]*[^\\s\\x00-\\x1F\\x7F-\\x9F\\u2028\\u2029])?$",
                  "description": "What the test compares against: one non-empty, trimmed line, never holding ' — ', never starting with '— ' and never ending with ' ·' (these three checked by phax, not by this JSON Schema)."
                },
                "loop": {
                  "type": "string",
                  "enum": [
                    "acceptance",
                    "in-phase"
                  ]
                },
                "criterion": {
                  "anyOf": [
                    {
                      "type": "string",
                      "pattern": "^[^\\s`\\x00-\\x1F\\x7F-\\x9F]+$",
                      "description": "An acceptance criterion id from the source spec's JSON sidecar: a run of non-whitespace characters, no backtick, neither 'acceptance', 'in-phase' nor 'oracle' (that last checked by phax, not by this JSON Schema)."
                    },
                    {
                      "type": "null"
                    }
                  ]
                }
              },
              "required": [
                "guarantee",
                "size",
                "technique",
                "oracle",
                "loop",
                "criterion"
              ],
              "additionalProperties": false,
              "description": "One test line of a phase's test strategy, rendered as `- <guarantee> — <size> · <technique> · <oracle> · <loop>[ · <criterion>]`, one per line under the phase's `### Test strategy` heading. `criterion` is an acceptance criterion id from the source spec's JSON sidecar, or null."
            }
          },
          "implementationOrder": {
            "type": "array",
            "items": {
              "$ref": "#/$defs/NonEmptyString"
            }
          },
          "excludedScope": {
            "type": "array",
            "items": {
              "$ref": "#/$defs/NonEmptyString"
            }
          },
          "verification": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "expectedHandoff": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "commit": {
            "type": "object",
            "properties": {
              "subject": {
                "$ref": "#/$defs/NonEmptyString"
              },
              "body": {
                "$ref": "#/$defs/NonEmptyString"
              }
            },
            "required": [
              "subject",
              "body"
            ],
            "additionalProperties": false
          },
          "assignmentReason": {
            "anyOf": [
              {
                "$ref": "#/$defs/NonEmptyString"
              },
              {
                "type": "null"
              }
            ],
            "description": "Why this phase's model and effort depart from the assignment the phax-planning skill gives it; null when they do not. Rendered as an **Assignment reason:** line, never extracted."
          },
          "model": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "effort": {
            "type": "string",
            "enum": [
              "none",
              "off",
              "low",
              "medium",
              "high",
              "xhigh",
              "max",
              "ultracode",
              "ultra"
            ]
          }
        },
        "required": [
          "id",
          "title",
          "objective",
          "detailedInstructions",
          "planMarkdownAnchor",
          "plannedFilesToCreate",
          "plannedFilesToEdit",
          "optionalFilesToEdit",
          "mode",
          "acceptance",
          "boundaryContracts",
          "testStrategy",
          "implementationOrder",
          "excludedScope",
          "verification",
          "expectedHandoff",
          "commit",
          "assignmentReason",
          "model",
          "effort"
        ],
        "additionalProperties": false
      }
    }
  },
  "required": [
    "$schema",
    "kind",
    "sourceSpec",
    "completesSpec",
    "run",
    "preamble",
    "phases"
  ],
  "additionalProperties": false,
  "description": "Checked by phax's parser, not by this JSON Schema: completesSpec is a boolean beside a sourceSpec path and null beside sourceSpec: null; in the preamble, question ids are unique across openQuestions and arbitratedQuestions, and each question's option ids are unique; no option has the id `other` and no `recommendation` is `other`, because `other` is reserved and implicit on every question; each question's `recommendation` names one of its options; and each arbitrated question's verdict, and every verdict in its history, has `chosen` name one of its options or the reserved `other`, and `abandoned` hold exactly the other listed options, each once (every listed option when `chosen` is `other`), and a decided verdict's `phase` names one of the plan's phases; and an authoring session's answer leaves every question open, so its preamble.arbitratedQuestions is [].",
  "$defs": {
    "NonEmptyString": {
      "type": "string",
      "pattern": "^[\\s\\S]+$"
    }
  }
}
```
