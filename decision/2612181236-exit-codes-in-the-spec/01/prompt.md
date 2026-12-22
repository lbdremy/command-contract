# phax artifact decide --verdicts — plan `docs/plans/2612181236-exit-codes-in-the-spec-plan.md`

You transcribe verdicts a person has already made. The person decided; you decide nothing, and you never second-guess a choice.

Never write a file, and never run a command that changes the repository. phax checks your answer against the verdicts, then writes and commits the artifact itself.

## 1. The verdicts

The person gave 1 verdict, in the artifact's order: q-type-tests.

### q-type-tests — How are the type errors of a program without its labels tested (ac-labels-type-checked), given that `@ts-expect-error` and type assertions are closed by the lint?

- expect-type-of — vitest's `expectTypeOf` assertions in `src/internal/define.test.ts` against `Parameters<typeof defineProgram<readonly [typeof build]>>[0]`, judged by the existing type check — abandons: A check of a written `defineProgram(...)` call and its diagnostic. The test proves that the parameter type refuses each shape, not the text or the site of the error a program author reads.
- tsc-fixtures — A medium test that writes each program to a temporary project and runs the pinned TypeScript compiler on it, asserting one diagnostic per refused program — abandons: Speed and self-containment. Every test run spawns the TypeScript 7 compiler, and the fixtures are strings outside the type-checked project, so a rename breaks them only when the test runs.

Rationale: `expectTypeOf` ships with vitest, which the repository already uses (and its lint already prefers it), so it adds no dependency or process. The type check judges it on every phase. Asserting against `defineProgram`'s own instantiated parameter tests the real signature: a parameter that refuses the shape is a call that does not compile. The diagnostic's wording is TypeScript's, so pinning it would add brittleness without adding any guarantee.

Recommendation: expect-type-of
Chosen: expect-type-of — it follows the recommendation
Note: The recommendation: the type check judges defineProgram's own parameter on every phase, with no added tool; the diagnostic's wording is TypeScript's.

## 2. Each verdict

For each verdict above, write:

- chosen: the option the person chose, exactly;
- abandoned: every other listed option;
- advocate: the strongest case for an abandoned option;
- principles: the doctrine principle ids the verdict rests on, only ids the doctrine below defines (C1, C2, C3, C4, C5, E0, P1, P2, P3, P4, P5, P6, P7, P8, P9);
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

## Doctrine

---
name: phax-decide-plan
description: Default arbitration doctrine for `phax artifact decide` on a plan and for the planning agent's technical arbitrations when no human is in the session — split by shippable surface, acceptance first when the surface is shown and an acceptance provider is configured, footprint discipline, model and effort left to the planner, docs last.
---

> Bundled default doctrine, landed by hand on 2026-09-24; wired into the
> skill catalog by the `artifact-decide` plan. A project extends it with `--doctrine <file>` or
> replaces it with a project-scoped skill of the same name.

# phax decide — plan doctrine

You are arbitrating a **plan's technical arbitrations** — the choices the spec left open
("what, not how"): contract shapes, phase decomposition, which layer owns a behaviour,
what a phase may touch. The `phax-planning` skill says: *frame every option by its
dominant loss, recommend the option whose loss is acceptable*. This doctrine says what
to do when there is no human to ask.

A plan's unsettled arbitrations are its **open questions**, in the same shape as a
spec's: `{ id, question, options: [{ id, label, abandons }], recommendation, rationale }`,
where `recommendation` is the `id` of one option. The plan keeps two sections, **open**
(`preamble.openQuestions`) and **arbitrated** (`preamble.arbitratedQuestions`); a decided
question moves from the first to the second with its verdict. The framing questions
`F1`–`F5` come from decide's prompt, not from this doctrine.

## The headless clarify gate (`P1`)

The planning skill stops and asks a human when two viable approaches sacrifice different
things. Without a human, classify first, mechanically:

- If an option **changes the item's public surface** (adds, removes or alters a command,
  flag, config key, file format, API or UI the spec claims) or **contradicts a §9
  decision**, it is a *spec question*: escalate it to `decide` on the spec (spec
  doctrine, fresh session); do not resolve it in the plan.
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
  the code's design stay in-phase (see the planning skill's "What makes a good acceptance test").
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
  skill; kept here so a decision can cite it).
- `P9` (`C1`) **Amend, don't drift.** When execution shows the spec was wrong, the plan does not
  quietly deviate; the spec gets a dated amendment and the plan is adjusted against it.

## Not choosing: propose and escalate, in three modes

Choosing is not the only move. When no option fits — the question is badly posed, a
finding is wrong, an option outside the menu is better — the arbiter **proposes and
escalates**: it writes its proposal (another option, a better question, a dismissed
finding with its reason) and asks for a human arbitration. Its proposal never wins by
itself. At equal value, prefer the option cheaper to reverse (reversal is a cost that
grows toward production; only the destructive is a floor). Three modes:

- **interactive** — the human decides everything, the agent facilitates. The doctrine is
  written for this mode first: arbitration is where human attention belongs.
- **headless** — the agent decides within the menu and escalates what is off-menu, what
  changes the public surface, what reverses an earlier decision.
- **verdicts** — `phax artifact decide --verdicts`: not the agent-decides `headless` mode
  above. A person has already chosen, and the writer transcribes their choices. For each
  verdict it writes the advocate, the principles, the reversibility, the `phase` the question
  belongs to and, for a departure, the plan revisions the choice implies and `revised`. A
  verdict that chooses the recommendation after a departing verdict restores it: the writer
  undoes that departure's plan revisions and names the sections it restores in `revised` (`[]`
  when the departure revised nothing; either when the departure records no revised sections,
  as a hand-authored Decision block does). Any other verdict that follows has `revised: []`. phax
  sets `why` (the person's note, or the question's rationale when there is none), `by` and
  `at`. The writer never adds an option and never changes a choice.
- **headless total** — *later, not implemented*: no escalation; the agent decides; its
  reservations and proposals are recorded as information for the reader; the one floor
  is that a destructive decision stops instead of being taken. What the headless mode
  escalates in practice will say whether this mode is wanted and with which floor.

In every mode the proposal is **recorded** (`escalate` or `note`), so a mode without
escalation defers the best move instead of losing it. Escalations are counted by the
caller; an arbiter that escalates everything is visible.

## Output

The spec doctrine's verdict, with `principles` citing `P*` ids (and `E0`, `C1`–`C5`), and
a required `phase`. A decided question keeps its `id`, `question`, `options`,
`recommendation` and `rationale`, moves to `preamble.arbitratedQuestions`, and carries:

```json
{ "kind": "decided", "chosen": "split", "abandoned": ["merge"],
  "why": "…", "advocate": "The strongest case for merge: …",
  "principles": ["P2"],
  "reversibility": "cheap" | "costly" | "irreversible",
  "revised": [], "phase": "phase-02" }
```

- The choice: `chosen` is an option `id`, or the reserved `other`, implicit on every question
  and never listed among the options; `abandoned` is exactly the other listed option ids, so
  every listed option when `chosen` is `other`.
- The citations: `principles` lists ids that open list items in the loaded doctrine (this
  skill and any `--doctrine` file).
- The body: `revised` names the plan sections the verdict changed, empty when none; a
  verdict that departs from the recommendation names at least one.
- The phase: `phase` is the `phase-NN` id of a phase the plan has, the one the decision
  concerns most.
- The attribution: phax sets `by` (the operator, by the committing git identity) and
  `at`, and keeps the plan's `sourceSpec` and `completesSpec` as they were.
- The record: a re-arbitrated question keeps its previous verdict at the end of
  `history`.

The plan is not approved while an open question remains. The headless modes above record
a proposal as `escalate` (a spec question goes to decide on the spec); the interactive
verdict has no such field — the operator decides.

## The plan document (sidecar of `docs/plans/2612181236-exit-codes-in-the-spec-plan.md`)

```json
{
  "$schema": "https://docs.phax.run/schemas/plan-document/0.43.0.json",
  "kind": "plan",
  "sourceSpec": "docs/specs/2612141742-exit-codes-in-the-spec.md",
  "completesSpec": true,
  "run": {
    "shortName": "exit-codes-in-the-spec",
    "title": "Exit codes in the spec",
    "requiredCommands": [],
    "gateProfile": "standard"
  },
  "preamble": {
    "summary": "A command's exit codes leave the usage spec's prose and become usage `exit_code` nodes, and every program labels its codes. Three phases, inside-out. phase-01 changes what `usageSpec` writes: each command's codes from `exitCodesOf` become `exit_code <code> \"<label>\"` nodes, the last children of the command's block; the `Exit codes:` list leaves `long_help` and `help_md`; the root's `after_long_help` exits text becomes two root `exit_code` nodes, `refused` then `defect`. The conformance cases that pinned the old text are amended (the package is unreleased), and a new case pins the nodes. phase-02 makes `exitLabels` required. `defineCommand` and `defineGroup` carry a command's codes as literal types, `defineProgram` asks for a label for 0 and for every one of them, and the runner stops a program that reaches it without labels. Every program in the repository then labels its codes. phase-03 rewrites the README's \"A command's texts\" paragraph and its `hello` example, and ticks the roadmap item. The terminal's `--help` `Exit codes:` block (`exitCodesBlock` in `src/adapters/commander.ts`) is never touched: it stays byte for byte as it is.",
    "requiredCommandsNote": "No new command. The tests already run the `usage` CLI that mise pins (`src/internal/runner/usage.test.ts`), and the type-level assertions run in the existing type check (`tsconfig.test.json` covers `src/**` and `examples/**`).",
    "technicalArbitrations": [
      "Phase order: the spec changes first (phase-01), and labels become required after (phase-02). Loss accepted: between the two phases, a program that labels no code gets the root nodes but no command nodes. That state is never released. The other order would first add the `Exit codes:` list to every command's `long_help` in every pinned test, then take it out again.",
      "How `defineProgram` knows a command's codes: `CommandDef`, `Command` and `Group` get one more type parameter, the union of the command's codes, defaulting to `ExitCode` (`number`). `defineCommand` infers it from the values of `exits` and the keys of `verdicts`, and `defineGroup` takes the union of its entries' codes. `defineProgram` asks for `exitLabels` covering `0 | <codes>`. Loss accepted: the public `Command` and `Group` types get a parameter, and a command typed by hand as a plain `Command` (for example `listTodos` in `src/internal/runner/testing/todos.ts`) widens its codes to `number`. Its labels are then checked only by the runner, at run time. The alternative, requiring `exitLabels` only to be present, would type-check a program that lacks the label for 3, which `ac-labels-type-checked` refuses.",
      "Extra labels stay allowed: `exitLabels` must cover 0 and every declared code, and may also label codes that no command declares (the required record is intersected with `Readonly<Record<number, string>>`). Loss accepted: a stale label, for a code no command answers any more, goes unnoticed. The runner has never refused such a label, and the spec asks only for coverage.",
      "`exitLabels` is required in the `Program` contract (`src/contracts/command.ts`) as well as in `defineProgram`'s `ProgramDeclared`, because every program declares them. Loss accepted: any `Program` value built by hand must label its codes too. A test that bypasses the types cannot use a type assertion (Oxlint closes them), so it deletes the key from a copy with `Reflect.deleteProperty`, or labels a plain `Command` incompletely. The runner keeps its run-time stop for such objects.",
      "Where the nodes sit. A command's `exit_code` nodes are the last children of its block, after its `env` nodes, examples, flags and args. The two root nodes stand where `after_long_help` stood: after `version`, `license`, `min_usage_version` and `about`, and before `config`, the root flags, `complete` nodes and the first `cmd`. Loss accepted: a reader of the raw KDL finds a command's codes after its arguments, not near its help.",
      "Conformance case ids: `usage.program-exits`, `usage.manual-entry`, `usage.from-definitions` and `usage.program-env` are amended in place, which the spec allows because nothing is released. Two cases are new: `usage.command-exit-codes` (phase-01) and `exits.labels-required` (phase-02). Both go in a new array, `exitCodeCases`, spread right after `manualEntryCases` and before `gainCases`, so `case-ids.test.ts`, which requires the gain cases to end the table, still holds. Loss accepted: an amended id now asserts something other than what it first asserted, but a runner in another language keeps the same test names.",
      "The test programs (the conformance helpers in `cases.ts`, `todos.ts`, `argv-program.ts` and the like) derive their labels from their commands' `declaredCodes`, walking groups, with a generic label per code. Loss accepted: a helper's labels are generic text, and a helper cannot itself catch a missing label. The explicit type-level and run-time tests prove that instead."
    ],
    "openQuestions": [
      {
        "id": "q-type-tests",
        "question": "How are the type errors of a program without its labels tested (ac-labels-type-checked), given that `@ts-expect-error` and type assertions are closed by the lint?",
        "options": [
          {
            "id": "expect-type-of",
            "label": "vitest's `expectTypeOf` assertions in `src/internal/define.test.ts` against `Parameters<typeof defineProgram<readonly [typeof build]>>[0]`, judged by the existing type check",
            "abandons": "A check of a written `defineProgram(...)` call and its diagnostic. The test proves that the parameter type refuses each shape, not the text or the site of the error a program author reads."
          },
          {
            "id": "tsc-fixtures",
            "label": "A medium test that writes each program to a temporary project and runs the pinned TypeScript compiler on it, asserting one diagnostic per refused program",
            "abandons": "Speed and self-containment. Every test run spawns the TypeScript 7 compiler, and the fixtures are strings outside the type-checked project, so a rename breaks them only when the test runs."
          }
        ],
        "recommendation": "expect-type-of",
        "rationale": "`expectTypeOf` ships with vitest, which the repository already uses (and its lint already prefers it), so it adds no dependency or process. The type check judges it on every phase. Asserting against `defineProgram`'s own instantiated parameter tests the real signature: a parameter that refuses the shape is a call that does not compile. The diagnostic's wording is TypeScript's, so pinning it would add brittleness without adding any guarantee."
      }
    ],
    "arbitratedQuestions": []
  },
  "phases": [
    {
      "id": "phase-01",
      "title": "The usage spec writes exit codes as exit_code nodes",
      "objective": "`<program> --usage-spec` writes each command's codes as `exit_code <code> \"<label>\"` nodes in the command's block, with no `Exit codes:` list in `long_help` or `help_md`, and writes the program's `refused` and `defect` codes as two root `exit_code` nodes in place of the root's `after_long_help` text. usage's Markdown generator then renders the codes as Exit Status tables, and its JSON gives them as `exit_codes`. `--help` is unchanged.",
      "detailedInstructions": [
        "In `src/internal/usage.ts`, delete `exitCodesText`. `tailOf(command)` then gives only the topics (`### <name>\\n\\n<text>` each) and no longer takes the codes. `longHelpOf` and `helpMdOf` keep their logic. A command with no help, manual or topic then gets no `long_help` (its line is `cmd <name> help=\"<summary>\"`), and a command with a manual but no topic gets `help_md` equal to the manual.",
        "Add a function, for example `exitCodeNodes(depth, codes)`, that writes one `node(depth, `exit_code ${code} ${quoted(label)}`)` per `LabelledExitCode`, in the order `exitCodesOf` gives (ascending, each once). The label must go through `quoted`, the same escaping every other spec string gets (`\\\"`, `\\\\`, `\\n`, ...).",
        "In `commandNode`, compute `const codes = exitCodesOf(writing, command)` once. Append `...exitCodeNodes(depth + 1, codes ?? [])` as the last children of the command's block, after `argNodes`. Until phase-02, `codes` is `undefined` for a program without `exitLabels`, which writes no node.",
        "Write no `exit_code` node in a group's block (`entryNode`'s group branch) or in the help command's tree (`helpTreeNode`, `helpEntryLines`): only `commandNode` writes them.",
        "Replace `exitsNode` with a function that returns two root lines: `exit_code ${program.exits.refused} ${quoted(\"refused: an unknown command, an undeclared argument or option, an input that does not decode\")}`, then `exit_code ${program.exits.defect} ${quoted(\"defect: what no command declared, a bug\")}`. In `usageSpec`, spread them where `exitsNode(program)` stood (after the `about` line, before `configNode`). No root `after_long_help` is written any more. Update `usageSpec`'s doc comment.",
        "Keep `exitCodesOf` (`src/internal/shapes.ts`) as the one source for the help's block and the nodes. Do not compute codes or labels anywhere else. You may adjust its doc comment, which still says \"the usage spec's long help\".",
        "In `src/contracts/command.ts`, update the `CommandDef.manual` doc comment: `help_md` is the manual entry followed by the command's topics, and the exit codes are `exit_code` nodes, not part of `help_md`. Where `Program.exitLabels`'s comment describes the spec, say the same. Change no type in this phase.",
        "In `src/internal/conformance/cases.ts`, amend these cases (the package is unreleased, so editing them is allowed): (a) `usage.program-exits`: the root holds `exit_code ${REFUSED} \"refused: ...\"` immediately followed by `exit_code ${DEFECT} \"defect: ...\"`, both before `firstCommand(spec)`, and no root line starts with `after_long_help`. (b) `usage.from-definitions`: the header check that reads `head[6]` for `after_long_help ` now expects the two root `exit_code` lines in that position (widen the slice). (c) `usage.program-env`: the `config` block follows the root's last `exit_code` line, not `after_long_help`. (d) `usage.manual-entry`: `manualTail` expects `long_help=\"Builds the site.\\n\\n### links\\n\\nEvery link is followed.\" help_md=\"Writes the site.\\n\\n### links\\n\\nEvery link is followed.\"` on `build`'s line, with no `Exit codes:` (its program keeps `exitLabels: { 0: \"built\" }`). Update each amended case's comment.",
        "Add a conformance case `usage.command-exit-codes` in a new `const exitCodeCases: readonly Case[]`, spread in `cases` right after `...manualEntryCases` and before `...gainCases`. It calls the runner with `--usage-spec` and checks, each through its own `defineProgram` with `exitLabels`: (1) labels `{ 0: \"the site was built\", 3: \"a link is broken\" }` with `build` declaring `exits: { BrokenLink: 3 }`: exit 0, and `build`'s block holds exactly `exit_code 0 \"the site was built\"` then `exit_code 3 \"a link is broken\"` and no other `exit_code`. (2) A command with two exits sharing code 5 and a verdict code 4: its block holds exactly the `exit_code` nodes 0, 4 and 5, in that order, once each. (3) A label for 0 containing a double quote, a backslash and a newline is written escaped (`\\\"`, `\\\\`, `\\n`). (4) With `helpCommand: true`, a group `site` holding `build`, and `build` declaring a topic: the `site` block's own children (not those of the nested `build` block) and the `cmd help` tree hold no `exit_code`, while `build`'s block does. (5) A command with a summary and nothing else: its line is `cmd <name> help=\"<summary>\"` with no `long_help` or `help_md`. Write small helpers to read a block's own children and its `exit_code` lines if `blockOf` does not already give them.",
        "Update the runner tests that pinned the old texts. In `src/internal/runner/help-topics.test.ts` (the usage-spec assertions near line 220), `tour`'s line loses the `Exit codes:` list from its `long_help` and its block gains `exit_code 0 \"success\"`, `exit_code 4 \"gate failure\"` and `exit_code 13 \"awaiting review\"` as last children. `sweep`'s line becomes `cmd sweep help=\"Sweep the floors\"` with no `long_help`. In `src/internal/runner/manual-entry.test.ts`, the `test.each` table of tails no longer holds the list: the tails are the topics alone, or nothing.",
        "In `src/internal/runner/usage.test.ts`, add a test that runs the real `usage generate json` (the existing `parsedByUsage`/`siteReadByUsage` pattern) on a labelled program's spec. It checks that usage reads the command's codes as its `exit_codes` and the root's `refused` and `defect` as the root's `exit_codes`. Extend the decoding schema only by the fields read, and look at the actual JSON shape usage 7.5.0 prints before you write the schema.",
        "Create `src/internal/runner/exit-codes.test.ts` (the `call` helper with the commander runner and memory io, as `help-topics.test.ts` uses it). Test (a): a program with `exitLabels: { 0: \"the site was built\", 3: \"a link is broken\" }` and `build` with `exits: { BrokenLink: 3 }`: `build --help` exits 0 and its out contains `Exit codes:\\n  0  the site was built\\n  3  a link is broken`. Test (b): a program of several commands with different exits and verdicts (including a shared code, a verdict code and a code of two digits, so the padding varies). For each command, the (code, label) pairs read from its `--help` `Exit codes:` block (the lines after `Exit codes:` up to the blank line, split on the run of spaces after the code) equal, in order, the pairs read from its block's `exit_code` nodes in `--usage-spec`."
      ],
      "planMarkdownAnchor": "#phase-01-spec-nodes",
      "plannedFilesToCreate": [
        "src/internal/runner/exit-codes.test.ts"
      ],
      "plannedFilesToEdit": [
        "src/internal/usage.ts",
        "src/contracts/command.ts",
        "src/internal/conformance/cases.ts",
        "src/internal/runner/help-topics.test.ts",
        "src/internal/runner/manual-entry.test.ts",
        "src/internal/runner/usage.test.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/shapes.ts",
        "src/internal/conformance/manual-entry.test.ts",
        "src/internal/conformance/case-ids.test.ts",
        "src/internal/runner/help.test.ts",
        "src/internal/runner/program-gains.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "Producer `usageSpec` (`src/internal/usage.ts`), consumer the `usage` CLI 7.5.0 and any reader of the spec. The shape between them is a child node `exit_code <integer> \"<KDL string>\"` under a command's `cmd` block, and the same at the root. Producer `exitCodesOf` (`src/internal/shapes.ts`), consumers `usageSpec` and the commander adapter's `exitCodesBlock`: one ordered list of `{ code, label }`, read by both and never recomputed.",
      "testStrategy": [
        {
          "guarantee": "a labelled command's block holds exit_code 0 then exit_code 3 with their labels, and no other exit_code node",
          "size": "small",
          "technique": "example",
          "oracle": "expected KDL lines in usage.command-exit-codes",
          "loop": "in-phase",
          "criterion": "ac-command-nodes"
        },
        {
          "guarantee": "two exits sharing code 5 and a verdict code 4 give exactly the nodes 0, 4 and 5, ascending, each once",
          "size": "small",
          "technique": "boundary",
          "oracle": "expected node list in usage.command-exit-codes",
          "loop": "in-phase",
          "criterion": "ac-codes-once-ascending"
        },
        {
          "guarantee": "a label holding a double quote, a backslash and a newline is written escaped as the spec's other strings",
          "size": "small",
          "technique": "example",
          "oracle": "the escaped text \\\" \\\\ \\n in the exit_code 0 line",
          "loop": "in-phase",
          "criterion": "ac-label-quoted"
        },
        {
          "guarantee": "a group's own children and the cmd help tree hold no exit_code node while the command's block does",
          "size": "small",
          "technique": "example",
          "oracle": "a scan of the spec's block lines in usage.command-exit-codes",
          "loop": "in-phase",
          "criterion": "ac-groups-and-help-tree"
        },
        {
          "guarantee": "long_help and help_md carry the help or manual then the topic, and neither holds Exit codes:",
          "size": "small",
          "technique": "example",
          "oracle": "build's cmd line byte for byte in the amended usage.manual-entry",
          "loop": "in-phase",
          "criterion": "ac-texts-without-list"
        },
        {
          "guarantee": "a command with only a summary gets help= and no long_help or help_md property",
          "size": "small",
          "technique": "boundary",
          "oracle": "the expected cmd line",
          "loop": "in-phase",
          "criterion": "ac-no-tail-no-long-help"
        },
        {
          "guarantee": "the root holds exit_code refused then exit_code defect with the library's sentences, before the first cmd",
          "size": "small",
          "technique": "example",
          "oracle": "expected root lines in the amended usage.program-exits",
          "loop": "in-phase",
          "criterion": "ac-root-nodes"
        },
        {
          "guarantee": "no root line starts with after_long_help",
          "size": "small",
          "technique": "example",
          "oracle": "absence of the line in usage.program-exits and usage.from-definitions",
          "loop": "in-phase",
          "criterion": "ac-no-root-text"
        },
        {
          "guarantee": "build --help still prints its Exit codes: block as before the change",
          "size": "small",
          "technique": "example",
          "oracle": "the block text as written before the change",
          "loop": "in-phase",
          "criterion": "ac-help-unchanged"
        },
        {
          "guarantee": "for every command, the (code, label) pairs of its exit_code nodes equal in order those of its --help Exit codes: block",
          "size": "small",
          "technique": "table",
          "oracle": "the same command's --help block read back",
          "loop": "in-phase",
          "criterion": "ac-help-and-spec-agree"
        },
        {
          "guarantee": "usage 7.5.0 reads a command's nodes as its exit_codes and the root's as the root's exit_codes",
          "size": "medium",
          "technique": "example",
          "oracle": "usage generate json output",
          "loop": "in-phase",
          "criterion": null
        }
      ],
      "implementationOrder": [
        "`src/internal/usage.ts`: tail without the list, the command nodes, the root nodes.",
        "Doc comments in `src/contracts/command.ts` (and `shapes.ts` if touched).",
        "Amend the four conformance cases, then add `usage.command-exit-codes` in `exitCodeCases`.",
        "Update `help-topics.test.ts` and `manual-entry.test.ts`, then add the usage-CLI test in `usage.test.ts`.",
        "Create `src/internal/runner/exit-codes.test.ts`."
      ],
      "excludedScope": [
        "Making `exitLabels` required, the type parameter for codes, and the runner's stop for a program without labels (phase-02).",
        "Any change to the `--help` `Exit codes:` block or to `exitCodesBlock` in `src/adapters/commander.ts`.",
        "Labelling programs that declare no `exitLabels` today (phase-02).",
        "README and roadmap (phase-03).",
        "How usage orders root codes in its Markdown tables, and its man page."
      ],
      "verification": "The conformance suite holds with the amended `usage.program-exits`, `usage.manual-entry`, `usage.from-definitions` and `usage.program-env` and the new `usage.command-exit-codes`. The new usage-CLI test shows `usage generate json` giving the command's and the root's `exit_codes`. `exit-codes.test.ts` shows the help block unchanged and in agreement with the nodes. A grep of `src/` finds no `after_long_help` written at the root and no `Exit codes:` built in `src/internal/usage.ts`.",
      "expectedHandoff": "The names and signatures of the new node-writing functions in `src/internal/usage.ts`, and where the root and command nodes sit. The ids of the amended and new conformance cases and the name of the `exitCodeCases` array. The JSON field names usage 7.5.0 prints for command and root exit codes, as read in `usage.test.ts`. Any pinned help or spec expectation you had to change beyond the files listed. Every deviation from the planned file lists, with its reason.",
      "commit": {
        "subject": "feat(usage): write exit codes as exit_code nodes",
        "body": "A command's codes, from exitCodesOf, are now exit_code nodes at the end of its block in the usage spec, and the Exit codes: list leaves long_help and help_md. The program's refused and defect codes become two root exit_code nodes in place of the root's after_long_help text. usage renders them as Exit Status tables and gives them as exit_codes in its JSON. --help keeps its Exit codes: block unchanged.\n\nThe conformance cases that pinned the old text (usage.program-exits, usage.manual-entry, usage.from-definitions, usage.program-env) are amended, which the unreleased package allows. usage.command-exit-codes pins the nodes."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-5",
      "effort": "medium"
    },
    {
      "id": "phase-02",
      "title": "Every program labels its exit codes",
      "objective": "`defineProgram` refuses, at type checking, a program that does not declare in `exitLabels` a label for 0 and for every code its commands declare. The runner stops, with its `defect` code, a program that bypasses the types without a label, including one with no `exitLabels` at all. Every program in the repository declares its labels, so every command's `--help` shows its `Exit codes:` block and every command's block in the spec holds its `exit_code` nodes.",
      "detailedInstructions": [
        "Types (`src/contracts/command.ts`, `src/internal/define.ts`): give `CommandDef` a last type parameter for the command's codes, for example `X extends ExitCode = ExitCode`, and carry it in `Command<R, P, X>` and `Group<R, P, X>` (defaults keep every existing use compiling). `defineCommand` (the function `expecting<P>()` returns) must infer `X` as the literal union of the values of `exits` and the numeric keys of `verdicts`: `{ BrokenLink: 3 }` gives `3`, and `{ 4: pred }` gives `4`. Keep the existing guarantees: `exits` still asks for every error tag of `E` and no other, `OutputRequired` still applies, and `E` is still inferred from `run`. Write a type such as `CodesOf<C>` that gives the codes of a command or group (a group: the union over its entries).",
        "`defineGroup` returns a `Group` carrying the union of its entries' codes. `defineProgram`'s `ProgramDeclared` turns `exitLabels` into a required key typed `Readonly<Record<0 | CodesOf<C[number]>, string>> & Readonly<Record<number, string>>`, so that a missing label is an error and an extra one is allowed. For commands typed as a plain `Command` (codes `number`), this asks only for the key. Make `Program.exitLabels` required in the contract (`src/contracts/command.ts`) and rewrite its doc comment: 0 and every declared code, shown in `--help`'s `Exit codes:` block and written as the spec's `exit_code` nodes; an object past the types without a label stops the program with its `defect` code.",
        "Check the variance: a `Command<R, P, 3>` must still stand where a `Command<any>` or a `Command<unknown>` is read (`Program.commands`, the runner, `usageSpec`, the catalogue), and a `verdicts` record with literal keys must still fit `Readonly<Record<number, ...>>`. Export a new type from `src/index.ts` only if a consumer needs it (Knip runs strict on production exports). Add no `any` outside the two files `.oxlintrc.json` already exempts.",
        "Runner (`src/internal/runner/run.ts`, `exitLabelMissing`): a program with no labels is no longer exempt. With `exitLabels` absent, read the labels as `{}`, so the first command in program order reports its code 0: `error: <command> answers 0, which the program's exit labels do not name`, with the `defect` code, before anything answers. Read the possibly absent key through a parameter typed `{ readonly exitLabels?: Readonly<Record<number, string>> }`, as `exitCodesOf` does, rather than with any assertion. `exitCodesOf` keeps its parameter type and logic.",
        "Type-level tests in `src/internal/define.test.ts`, with vitest's `expectTypeOf` (no `@ts-expect-error`, no type assertion: both are closed by the lint). Define `build` with `exits: { BrokenLink: 3 }` (a `Data.TaggedError` it fails with), and let `Declared = Parameters<typeof defineProgram<readonly [typeof build]>>[0]`. Assert that a program shape with no `exitLabels`, one whose labels lack 0, and one whose labels lack 3 each `.not.toExtend<Declared>()`, while the shape labelling 0 and 3 `.toExtend<Declared>()`. Also assert that a group holding `build` passes its code 3 to the program. Put the assertions inside a `test(...)` so vitest collects the file. These assertions are judged by the type check, not by the test run. If the operator decides `q-type-tests` differently, follow that decision.",
        "Add the conformance case `exits.labels-required` to `exitCodeCases` in `src/internal/conformance/cases.ts` (the array phase-01 created, before `gainCases`). Case (a): a labelled program copied with `{ ...program }`, `exitLabels` deleted with `Reflect.deleteProperty`, and one of its commands called. Case (b): a program whose commands are plain `Command`s, with `exitLabels: { 0: \"built\" }` while a command declares code 3. In each, the call exits with the program's `defect` code, stderr names the command and the unlabelled code, and no `run` is called.",
        "Label every program in the repository. In `cases.ts`, give the program-building helpers (`program`, `programWith`, `programOf`, `envProgram`, `manualTailed`, and any other `defineProgram` call) an `exitLabels` built by a small helper that walks the entries (groups through `commands`) and labels each code `declaredCodes` gives. Do the same for `src/internal/runner/testing/todos.ts` (`programOf`) and `src/internal/testing/property/argv-program.ts`, and for every inline `defineProgram` in the runner tests and `src/adapters/process-io.test.ts`. Give `examples/greet.ts` real labels (for example 0 and 3). A shared helper for the runner tests may go in `src/internal/runner/testing/labels.ts`.",
        "Fix the tests that the labels change. Every command's `--help` now ends its options with an `Exit codes:` block, and every command's spec block ends with `exit_code` nodes. Update each expectation that pinned an exact help text or an exact command block by adding exactly the block or the nodes, nothing else. In `help-topics.test.ts`, make `houseOf`'s labels required, and replace `lists no exit code when the program labels none` with the run-time stop of a program whose labels were deleted. In `manual-entry.test.ts`, drop the `exitLabels: undefined` row and make the labels required in `siteOf`. Check the cases that compare two helps to each other (for example `help` against `--help`): they should still hold.",
        "Run the whole test suite, the type check, Oxlint and Knip locally. Add no baseline entry and no disable comment. If a lint finding appears on the new types, change the code, not the baseline."
      ],
      "planMarkdownAnchor": "#phase-02-labels-required",
      "plannedFilesToCreate": [],
      "plannedFilesToEdit": [
        "src/contracts/command.ts",
        "src/internal/define.ts",
        "src/internal/define.test.ts",
        "src/internal/runner/run.ts",
        "src/internal/conformance/cases.ts",
        "src/internal/runner/help-topics.test.ts",
        "src/internal/runner/manual-entry.test.ts",
        "src/internal/runner/testing/todos.ts",
        "src/internal/testing/property/argv-program.ts",
        "examples/greet.ts",
        "src/adapters/process-io.test.ts",
        "src/internal/runner/groups.test.ts",
        "src/internal/runner/lifecycle-gains.test.ts",
        "src/internal/runner/manual-entry-stop.test.ts",
        "src/internal/runner/outcomes.test.ts",
        "src/internal/runner/policies.test.ts",
        "src/internal/runner/program-gains.test.ts",
        "src/internal/runner/repeatable-flags.test.ts",
        "src/internal/runner/run-session-gains.test.ts",
        "src/internal/runner/samples.test.ts",
        "src/internal/runner/usage.test.ts"
      ],
      "optionalFilesToEdit": [
        "src/internal/runner/testing/labels.ts",
        "src/internal/shapes.ts",
        "src/index.ts",
        "src/index.test.ts",
        "src/internal/catalogue.ts",
        "src/internal/usage.ts",
        "src/adapters/commander.ts",
        "src/internal/runner/exit-codes.test.ts",
        "src/internal/runner/help.test.ts",
        "src/internal/runner/json.test.ts",
        "src/internal/runner/catalogue.test.ts",
        "src/internal/runner/never-exits.test.ts",
        "src/internal/runner/stdin-flag.test.ts",
        "src/internal/runner/undeclared.test.ts",
        "src/internal/runner/faulty-runners.test.ts",
        "src/internal/runner/argv-inputs.test.ts",
        "src/internal/runner/cli-arguments.property.test.ts",
        "src/internal/testing/property/argv-inputs.ts",
        "src/internal/testing/rename-todo.ts",
        "src/internal/conformance/text-mode.test.ts",
        "src/internal/conformance/environment.test.ts",
        "src/internal/conformance/suite.test.ts",
        "src/internal/conformance/contract-only.test.ts",
        "src/internal/conformance/case-ids.test.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": "Producer `defineCommand` and `defineGroup`, consumer `defineProgram`: a command or group carries its codes as a literal union type, and `defineProgram` asks for a label for `0 | codes`. Producer the program author, consumer the runner and `exitCodesOf`: `Program.exitLabels` is a record from code to label, required by the contract. The runner treats an absent record as empty and stops with the `defect` code. Consumer conformance runners in other languages: `exits.labels-required` is a new id they name their test after.",
      "testStrategy": [
        {
          "guarantee": "a defineProgram with no exitLabels, with labels lacking 0, or with labels lacking 3 is a type error, and the program labelling 0 and 3 type-checks",
          "size": "small",
          "technique": "table",
          "oracle": "expectTypeOf against defineProgram's instantiated parameter, judged by the type check",
          "loop": "in-phase",
          "criterion": "ac-labels-type-checked"
        },
        {
          "guarantee": "a group passes its commands' codes to defineProgram, and exits still asks for every error tag and no other",
          "size": "small",
          "technique": "example",
          "oracle": "expectTypeOf on defineGroup's and defineCommand's results",
          "loop": "in-phase",
          "criterion": null
        },
        {
          "guarantee": "a program past the types, without exitLabels or without a declared code's label, exits with its defect code, names the command and the code on stderr, and runs nothing",
          "size": "small",
          "technique": "example",
          "oracle": "the exits.labels-required conformance case's verdict",
          "loop": "in-phase",
          "criterion": "ac-missing-label-stops"
        },
        {
          "guarantee": "every program in the repository labels its codes, so no test or conformance case expects a program without labels to run",
          "size": "small",
          "technique": "smoke",
          "oracle": "every conformance case held and the runner tests green",
          "loop": "in-phase",
          "criterion": null
        }
      ],
      "implementationOrder": [
        "The codes type parameter in `src/contracts/command.ts`, `CodesOf`, and `exitLabels` required in `Program`.",
        "`defineCommand`, `defineGroup` and `defineProgram` in `src/internal/define.ts`, then the type-level tests in `define.test.ts`.",
        "`exitLabelMissing` in `run.ts`.",
        "The labelling helpers in `cases.ts`, `todos.ts` and `argv-program.ts`, then `exits.labels-required`.",
        "Label each remaining `defineProgram` (tests, `examples/greet.ts`), then fix the help and spec expectations the labels change."
      ],
      "excludedScope": [
        "Any change to what the usage spec writes or to the `--help` block (done in phase-01, untouched here).",
        "Labelling `refused` and `defect` through `exitLabels`: their meanings stay the library's sentences.",
        "`declaredCodes`: which codes a command declares does not change.",
        "README and roadmap (phase-03).",
        "`usageSpec` refusing what the runner refuses (a separate roadmap item)."
      ],
      "verification": "`define.test.ts`'s `expectTypeOf` assertions compile: the program without labels, the one without 0 and the one without 3 are refused, and the complete one is accepted. Deleting the label for 3 from the complete shape makes the type check fail, which you can confirm locally and then revert. `exits.labels-required` holds for both bypasses. Grepping `defineProgram(` across `src/`, `examples/` and the tests finds no call without `exitLabels`.",
      "expectedHandoff": "The new type parameter's name and position on `CommandDef`, `Command` and `Group`, the `CodesOf` type and where it lives, and the exact type of `exitLabels` in `ProgramDeclared` and in `Program`. The new wording of `exitLabelMissing` for a program without labels, if it changed. The labelling helper(s) and where they live. Every test or conformance expectation amended because help or spec output gained the block or the nodes, with the case id or test name. Every deviation from the planned file lists, with its reason.",
      "commit": {
        "subject": "feat(program): require a label for 0 and every declared exit code",
        "body": "defineCommand and defineGroup carry a command's codes as a literal type, and defineProgram asks exitLabels for a label for 0 and for each of them, so a program missing one no longer type-checks. Program.exitLabels is required in the contract. A program that bypasses the types without its labels, or with no exitLabels at all, is stopped by the runner with its defect code, naming the command and the code (exits.labels-required).\n\nEvery program in the repository now labels its codes. Every command's --help therefore shows its Exit codes: block, and every command's block in the usage spec holds its exit_code nodes."
      },
      "assignmentReason": "The phase designs type-level machinery no code in the repository shows yet: a code type parameter threaded through the public Command and Group types, inferred as literals by defineCommand without breaking the inference of the error tags, and checked by defineProgram. It also has to keep the variance the runner relies on, across many files.",
      "model": "claude-opus-5-5",
      "effort": "high"
    },
    {
      "id": "phase-03",
      "title": "README and roadmap for exit codes in the spec",
      "objective": "The README tells a program author where each command's exit codes appear: the Exit Status table of the generated reference, after the program's own codes, while `--help` keeps its `Exit codes:` block. Its `hello` example declares `exitLabels`, as every program now must. The roadmap ticks `exit-codes-in-the-spec`.",
      "detailedInstructions": [
        "In `README.md`, section \"A command's example\": add `exitLabels` to the `hello` program (`defineProgram({ ..., exits: { refused: 2, defect: 70 }, exitLabels: { 0: \"<label>\", 3: \"<label>\" }, commands: [greet] })`). Its labels must name 0 and `greet`'s code 3 (for example \"greeted\" and \"no one by that name\"). Keep `examples/greet.ts`'s labels and the README's in agreement if they show the same program. Add one sentence near the example: a program labels 0 and every code its commands declare, and the type checker refuses a program that does not.",
        "In `README.md`, section \"A command's texts\", rewrite the paragraph after the `usage generate md` snippet (\"The reference opens `site build` with the manual entry, followed by its exit codes when the program labels them ...\"). Per the spec's docs page: the reference opens `site build` with the manual entry, then its topics. The codes the program labels in `exitLabels`, which every program declares, appear as the entry's Exit Status table, after the program's own `refused` and `defect` codes, which usage lists first. `site build --help` still ends with its `Exit codes:` block. Keep the README's voice: short declarative sentences, no marketing.",
        "In `docs/roadmap.md`, tick the item: `- [x] **`exit-codes-in-the-spec`** (<date>) — ...`, in the form the `manual-entry` line above it uses, with the date the phase runs. Keep its description.",
        "Touch no code. Use the formatter's output for both Markdown files (`oxfmt`)."
      ],
      "planMarkdownAnchor": "#phase-03-docs",
      "plannedFilesToCreate": [],
      "plannedFilesToEdit": [
        "README.md",
        "docs/roadmap.md"
      ],
      "optionalFilesToEdit": [
        "examples/greet.ts"
      ],
      "mode": "headless",
      "acceptance": null,
      "boundaryContracts": null,
      "testStrategy": [],
      "implementationOrder": [
        "README's `hello` example and its sentence on labels.",
        "README's \"A command's texts\" paragraph.",
        "The roadmap's tick."
      ],
      "excludedScope": [
        "Any change under `src/`.",
        "Moving `docs/briefs/exit-codes-in-the-spec.md` or the spec to an archive, or pruning the roadmap: the maintainer does that.",
        "Release notes and the version: `first-release` is a separate item."
      ],
      "verification": "The README's `hello` program declares `exitLabels` covering 0 and 3, and its \"A command's texts\" paragraph says the reference shows the codes as the entry's Exit Status table, after the program's `refused` and `defect`, with `--help` keeping its block. The roadmap shows `exit-codes-in-the-spec` ticked with its date. Both files are formatted.",
      "expectedHandoff": "The final text of the rewritten README paragraph and of the labels in the `hello` example, and the date written on the roadmap line. Any deviation from the planned file lists, with its reason.",
      "commit": {
        "subject": "docs: say where a command's exit codes appear in the reference",
        "body": "The README's hello program declares its exitLabels, as every program now must. \"A command's texts\" says that the generated reference shows a command's labelled codes as the entry's Exit Status table, after the program's own refused and defect codes, and that --help keeps its Exit codes: block. The roadmap ticks exit-codes-in-the-spec."
      },
      "assignmentReason": null,
      "model": "claude-sonnet-5-5",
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
