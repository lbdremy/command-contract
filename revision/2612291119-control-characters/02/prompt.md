# Contract

# phax spec contract

Use this skill when you are asked to write or review a **spec** — the artifact under
`docs/specs/` that captures _what_ a change must do and _why_, before any planning or code.

This skill is phax's **contract** for a spec: the rules phax enforces, whatever else you
follow. How to write a good spec is the **doctrine**.

## Where the spec sits in the phax pipeline

```
spec (this skill)  →  plan.md (phax-planning)  →  phax plans lint  →  phax run (extraction + gates + reconciliation)
   what & why            how, decomposed            mechanical check        executable enforcement
```

A spec states the change's functional behavior and its consumption surface: what a consumer
sees and touches once the change ships (commands, config keys, endpoints, screens), which the
spec pins in its Surface section.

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

In a spec, such a question is one of the open questions, with its options and a
recommendation, and the Implementation-planning note never lists it as settled.

## What a spec holds

A spec has a title, then these sections, in this order:

- **§1 Context** — the situation today: what exists, and what a reader needs to know to
  understand the change.
- **§2 Problem** — what is wrong or missing, and why the current state is unacceptable.
- **§3 Product goal** — the change, stated as the outcome it brings, closed by a guiding rule:
  the one sentence a reader can hold the whole spec against.
- **§4 Terminology** — each domain term the spec uses, with its definition.
- **§5 Functional requirements** — the behavioral contract: each requirement is one EARS
  statement under a title.
- **§6 Surface** — the consumption interface of the change, element by element.
- **§7 Non-goals** — what is explicitly not in scope.
- **§8 Acceptance criteria** — testable Given/When/Then criteria, each tracing back to the
  requirements it proves.
- **§9 Open questions** — the ambiguities the author could not resolve: each a question with
  two or more options, each option naming what choosing it abandons, and a recommendation
  naming one option, with its rationale.
- **§9b Arbitrated questions** — the questions that have been decided, each with its decision.
- **§10 Implementation-planning note** — the handoff to the planner: what is settled, what is
  deliberately left open, and any constraint the plan must respect.
- **§11 Docs page** — the documentation page the change writes or updates, its reader and an
  example, or why the change needs none.

`other` is a reserved option id, implicit on every question: never list an option with the id
`other`, and never recommend it. A decision may choose it.

## EARS — required for every functional requirement

Every requirement in §5 must follow one of the five EARS (Easy Approach to Requirements
Syntax) patterns: one trigger, one behavior.

| Pattern          | Template                           | Example                                                               |
| ---------------- | ---------------------------------- | --------------------------------------------------------------------- |
| Ubiquitous       | The system **shall** …             | The system **shall** record the applied security posture per phase.   |
| Event-driven     | **WHEN** … **THE system SHALL** …  | **WHEN** a gate fails THE system SHALL open a same-session fix loop.  |
| State-driven     | **WHILE** … **THE system SHALL** … | **WHILE** a run is rate-limited THE system SHALL show the reset time. |
| Unwanted         | **IF** … **THEN** …                | **IF** a required command is unallowed THEN the preflight SHALL fail. |
| Optional feature | **WHERE** … **THE system SHALL** … | **WHERE** publish is enabled THE system SHALL open a pull request.    |

Rules:

- One requirement = one EARS sentence. If you need "and also", split it into two requirements.
- The subject is the system (phax) or a named component — never "we" or "the developer".

## Surface — the consumption contract

**Surface** is the consumption interface of the change: everything a consumer can see or
touch once it ships. Each §6 element names its kind and its name, and shows the element as the
consumer meets it.

- **Mark every element normative or indicative.** Normative: the exact name/shape is the
  contract — acceptance criteria cite it verbatim (``when `phax publish` runs…``, not "when
  publish is invoked") and tests verify it as written. Indicative: the intent binds but the
  planner may adjust the final name/shape.

### The summary of each element

Every surface element carries a `summary`: one sentence, in the consumer's words, saying what
the consumer can now do or sees differently. It never says where the change lives and never
how it is built. It is one line. The consumer depends on the kind: for `cli:` and `config:`
it is the operator, for `file:` and `api:` a reading tool or person, for `package:` a
dependent package, for `internal:` the phax code or agent that relies on it.

Good: Running `phax validate` checks each assignment bound against the routing catalog.
Bad: Adds a bounds check to the validate command's config loader.

**Users read `summary`, `before` and `after` in the release notes**, which print the summary,
then `after` and `before` as examples. So `summary` is one user-facing sentence starting with
a capital letter, and `before` / `after` are short real examples (about 20 lines at most): the
command and its output, or a file excerpt. Keep implementer notes out of them: no
indicative/normative remarks (that is `binding`'s job), no § references, no criterion or
question ids. A `$schema` URL names the release that ships the change.

An element lifted by `phax artifact migrate-documents` carries the placeholder
`(summary to write — lifted by phax artifact migrate-documents)`. The author replaces it with
the same sentence in the sidecar and on the §6 `Summary:` line, and `phax artifact approve`
and `complete` refuse the spec until they do.

## Acceptance criteria and traceability

Acceptance criteria are the contract made executable. Treat them as the **specification of the
E2E tests** the plan will write.

- Write each criterion in **Given / When / Then** form.
- Every criterion **traces back** to a §5 requirement with a `(refs §5.N)` citation. Every §5
  requirement is referenced by at least one acceptance criterion.
- A criterion id cannot be `acceptance` or `in-phase` (the test-line loop words) nor the
  retired `oracle`: a plan's test line names the criterion in the same position, and
  `phax plans lint`, extraction and the plan-document schema refuse such an id.
- The plan that consumes this spec **cites these criteria and §5 requirements** in its phases
  (`refs spec §5.2, AC "…"`), and the agents turn the criteria into E2E tests.

## Headless authoring

When the session is spawned by `phax artifact new spec <slug> --headless --brief <file|->`, or
revises a headless spec under `phax artifact revise`, the deliverable is the **spec document**
— a JSON object — and phax renders it deterministically to the sections above, writes the `.md`
with its JSON sidecar beside it, and commits both. The rules of this contract do not change;
only the container does.

- **The JSON object is your final message**, alone: no code fence, no commentary before or
  after it. The prompt carries the authoritative JSON Schema; `phax artifact schema spec`
  prints the same schema.
- **Write no files.** phax writes, renders and commits; a file you write is not the artifact.
- **Every key is required.** An empty section is an empty array or an explicit variant
  (`before: null`, `docsPage.kind: "none"`), never a missing key. Unknown keys are rejected.
- **Plain text, not Markdown structure.** Headings, numbering, `refs §` citations and the
  `None.` placeholders are rendered by phax.

Top-level keys, with the section each renders to:

| Key                  | Shape                                                        | Renders to                               |
| -------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| `version`, `kind`    | `1`, `"spec"`                                                | —                                        |
| `title`              | string                                                       | `# <Title>`                              |
| `ground`             | `[{ path, note }]` — files you read to write §1              | §1, a "Ground read:" list                |
| `context`            | string                                                       | §1 Context                               |
| `problem`            | string                                                       | §2 Problem                               |
| `productGoal`        | `{ statement, guidingRule }`                                 | §3, the rule as a blockquote             |
| `terminology`        | `[{ term, definition }]`                                     | §4 Terminology                           |
| `requirements`       | non-empty `[{ id, title, pattern, statement }]`              | §5, one `### 5.N` per requirement        |
| `surface`            | `[{ surface, summary, binding, before, after }]`             | §6 Surface                               |
| `nonGoals`           | `[string]`                                                   | §7 Non-goals                             |
| `acceptanceCriteria` | non-empty `[{ id, name, given, when, then, refs }]`          | §8, "Given …, when …, then …" + refs     |
| `openQuestions`      | `[{ id, question, options, recommendation, rationale }]`     | §9 Open questions                        |
| `arbitratedQuestions`| `[]` — required, and must be empty                           | §9b Arbitrated questions                 |
| `planningNote`       | `{ settled, open, constraints }` — three string arrays       | §10 Implementation-planning note         |
| `docsPage`           | `{ kind: "page", page, reader, example }` or `{ kind: "none", why }` | §11 Docs page                    |

The constrained shapes:

- **`pattern`** — the requirement's EARS pattern: `"ubiquitous"`, `"event"`, `"state"`,
  `"unwanted"` or `"optional"` (see EARS above). `statement` is the full EARS sentence.
- **`surface`** — the element's kind and name, prefixed by one of `cli: `, `config: `,
  `file: `, `api: `, `package: `, `internal: ` (e.g. `"cli: phax artifact schema"`).
- **`summary`** — one sentence, in the consumer's words: what whoever consumes this element
  can now do or sees differently. Never where the change lives, never how it is built. One
  line, no line break; phax refuses a missing, empty or multi-line summary. See the Surface
  section.
- **`binding`** — `"normative"` or `"indicative"` (see Surface above).
- **`before` / `after`** — the materialized element: `after` is the invocation, block or
  payload the consumer sees; `before` is its current form, or `null` for a new element.
- **Open questions** — each has two or more `options` of `{ id, label, abandons }`
  (`abandons` is the strongest thing choosing the option gives up), and `recommendation` is the
  `id` of one of them, argued in `rationale`, never the reserved `other`.
- **`arbitratedQuestions`** — required and always `[]`: an authoring session leaves every
  question open, and a non-empty array is refused as an invalid document. Each question renders
  under its id, with option ids on its bullets and its recommendation.

Traceability is checked when phax decodes the document, and the first violation rejects it:
requirement, question and per-question option ids are unique; every acceptance criterion's
`refs` names existing requirement `id`s; every requirement is referenced by at least one
criterion; every `recommendation` names one of its question's options. Requirement ids are
yours to choose — phax numbers the §5 headings by position and rewrites refs to match.

Where the doctrine or the session doctrine file contradicts the contract, the contract applies.

The doctrine in force is the text below. It replaces any doctrine sent earlier in this session, and no file or skill in the repository replaces it.

# Doctrine — default (`phax-spec-doctrine`)

---
name: phax-spec-doctrine
description: The default doctrine for writing a spec with phax — what, not how; a bounded spec; a materialized surface; criteria that test well; arbitrating on the dominant loss; the project policies a spec states; the anti-patterns; and how to review a spec. phax follows it when the project has no .phax/doctrine/spec.md, and the phax-spec contract applies over it.
---

# phax spec doctrine

This is phax's default way to write a spec well. The `phax-spec` skill is the contract: what a
spec holds and what phax enforces. A project replaces this doctrine whole with its own
`.phax/doctrine/spec.md`.

## What a spec is for

A phax spec is the **input spec**: it exists to be consumed once — by the phax planning skill
to produce a `plan.md`, and by the executing agents to write tests — then it is archived. The
durable source of truth after that is the code and its tests, never a spec file kept in sync
by hand.

Once a spec is Completed, code and tests are the source of truth. A readable spec _view_ can
be regenerated from the tests on demand — it is a derived report, not a file to maintain.

## What, not how

A spec is the _what_ and the _why_, never the _how_. Technology choices, file layout, module
names, and phase decomposition belong to the plan, not the spec. The one part of the visible
shape that DOES belong here is the **surface** — what the consumer sees and touches. If you
find yourself naming functions or sketching internals, you have left the spec layer.

- §5 states behavior only — no technology, no file names, no code.
- State the **observable** behavior, not the mechanism. `WHEN config is invalid THE system
  SHALL reject it` — not `THE system SHALL call validateConfig()`.
- EARS forces each requirement to be atomic and testable, which is exactly what makes the
  acceptance criteria and tests fall out cleanly.

## Size and naming

- Keep a spec to **1–3 pages**. If it grows past that, the feature is too big — split it into
  separate specs. A bounded spec is what makes the `Draft → Approved` gate meaningful.
- Refer to a spec by its slug in prose, commits and pull requests ("the `plan-prune`
  spec"), never by its stamp. The stamp only orders the directory.
- Give questions and options short kebab-case ids (`q-keep`, `keep-10`).

## Writing each section

- **Context** — quote the relevant config, artifact or behavior. No problem statement yet —
  just the ground.
- **Problem** — concrete, specific and honest: the problem motivates every requirement.
- **Product goal** — state the change as an outcome (what and why), not as a solution (how).
- **Terminology** — pin every domain term the spec uses unambiguously, so that a reader and an
  agent read each term the same way. Leave it empty only if the spec introduces no terms worth
  pinning.
- **Non-goals** — they bound the agent's exploration and the plan's surface. A spec without
  Non-goals is unbounded: always write them.
- **Open questions** — this is the Clarify gate: surface every unknown here rather than
  letting the planner guess. Frame each option of an arbitration by its dominant loss, never as
  a symmetric pros/cons list.
- **Implementation-planning note** — keep it to what the plan must respect; do not start
  planning here.

## Showing the surface

Without §6, the acceptance criteria quietly reference an interface nobody pinned ("when
publish is invoked" — invoked _how_?), the planner invents it, and the `Draft → Approved` gate
approves something vaguer than what ships — even though the surface is exactly the part a human
is best placed to judge. The surface is NOT the _how_ — it is the most observable part of the
_what_. The "what, not how" rule bans **internals** (modules, functions, algorithms, file
layout); it does not ban the surface.

What belongs in §6, by kind of change — and the form it must take:

| Change ships as | Materialize as                                                            |
| --------------- | ------------------------------------------------------------------------- |
| CLI             | the invocation line(s) and an output sketch; config as a before → after block with real keys |
| API             | example request and response payloads (error payload included), real field names |
| UI              | screens/states/actions in text, plus the committed design annex           |
| File format     | an example of the emitted/consumed file, at its user-visible location     |

What never belongs: module paths, function names, internal interfaces, storage layout — an
element earns its place in §6 only if a consumer can observe it from outside.

- **Show, don't describe.** Every element appears as the artifact the consumer will see —
  a config block with real field names, a real payload, a command line with its output
  sketch. "The config gains a key (exact name indicative)" in prose, with no block, is the
  vagueness this section exists to kill: write the sketch with real fields and mark it
  indicative instead. When the change replaces an existing surface, show **before → after**,
  quoting the current shape as it really is today. An indicative sketch with real fields beats
  an accurate abstraction.
- **The marking guards against over-specification.** Freezing a flag name early is sometimes
  premature, but that must be an explicit choice (indicative), never vagueness by omission.
- **Visual UI: text carries structure, an annex carries design.** The section lists screens,
  states, and actions in text; the visual design lives in a design artifact (image, wireframe,
  Figma export) committed next to the spec and referenced from §6, with the same
  normative/indicative marking. The annex is part of the spec — archived with it, spent fuel
  like the rest.
- **No surface, no section?** If the change genuinely has no consumer-visible surface (a pure
  behavioral fix behind an existing interface), say so in one line rather than omitting the
  section silently.

## Criteria that test well

- Write one criterion per meaningful behavior, against observable behavior.
- An uncovered requirement is either untestable (rewrite it) or unowned (add a criterion).
- The chain from requirement to criterion to test lets the spec be archived safely: the
  behavior now lives in tests, and a spec _view_ can be decompiled from those tests later.
  The original intent and rationale that do not fit a test (perf budget, security posture, UX
  feel) live in the spec's Context and Product goal and, after archival, in commits and PRs —
  not in a maintained spec file.

## Arbitrate on what you abandon

When a spec must choose between viable options, do not weigh symmetric pros/cons lists:
both columns fill endlessly, everything appears to weigh the same, and the list ends up
justifying whichever preference came first. Instead, name — per option — the **dominant
loss**: the strongest thing you abandon by choosing it. The decision becomes a comparison
of losses, and the recommendation states which loss is acceptable and why.

One line per option is enough. If you cannot name what an option abandons, you have not
understood the option yet — that, not a longer pros list, is the signal to dig further.

## Rules of thumb

- **What, not how.** Functional requirements describe behavior. The moment a requirement names
  a function, a module, a library, or a phase order, it has crossed into the plan's territory —
  move it to the Implementation-planning note as a constraint, or drop it.
- **The surface is what, not how.** Commands, config keys, endpoints, screens are the contract
  the consumer touches — pin them in §6 (normative or indicative), never leave them for the
  planner to invent. "No internals" and "no surface" are different rules; only the first holds.
- **One feature, one spec, 1–3 pages.** Bounded scope is what makes approval meaningful and
  keeps the agent's exploration tight.
- **Every behavior is gate- or test-verifiable.** If an acceptance criterion cannot be checked
  by a test or a gate, the requirement is too vague — sharpen it until it can.
- **No back-compat shims in persisted behavior.** Consistent with phax's schema policy: new
  fields/behaviors are required, removed ones are removed (rejected at validation), not retained
  as ignored-optional. Say so in the spec when it applies.
- **Explicit over permissive.** Prefer per-variant enums and named cases over a permissive
  superset that admits nonsense combinations. Specify the exact allowed set.
- **Arbitrate on what you abandon.** A trade-off is decided by comparing dominant losses,
  not by counting advantages. Name, per option, the strongest thing given up; recommend
  the option whose loss you accept.
- **The spec is spent fuel.** It is consumed once to produce the plan and the tests, then
  archived. Do not design it to be maintained alongside the code.

## Anti-patterns to avoid

- **Over-specification.** "When a spec becomes pseudo-code, you've written the program twice."
  If a requirement reads like an implementation, it is in the wrong layer.
- **Implementation detail in §5.** File names, function signatures, module paths, phase
  ordering — all belong to the plan, not the spec.
- **Untestable acceptance criteria.** "The system should be fast/robust/intuitive" — restate
  as an observable, checkable outcome or cut it.
- **Missing Non-goals.** An unbounded spec invites scope creep in the plan and the run.
- **Unstated surface.** Acceptance criteria that say "when publish is invoked" against a §6
  that never pinned the command: the planner ends up inventing the interface the human never
  approved. Pin it in §6 — or mark it indicative, explicitly.
- **Internals dressed as surface.** Module paths, function signatures, or internal interfaces
  listed in §6. If a consumer cannot observe it from outside, it is not surface — cut it.
- **Prose surface.** A §6 made of descriptions ("a registration exists, form indicative")
  with no materialized block. Described-only surface is still unstated surface — the planner
  ends up inventing the artifact anyway.
- **Unresolved ambiguity smuggled into §5.** Ambiguities go in §9 (Open questions) with a
  recommended default — never hidden as a vague requirement.
- **Symmetric pros/cons.** An advantages/disadvantages list where everything weighs the
  same and the recommendation appears from nowhere. Restate each option as its dominant
  loss and arbitrate on that.
- **False confidence.** Matching a wrong spec satisfies no real requirement. The value is the
  thinking done while writing the spec, not the document itself — interrogate the problem.
- **Free-floating requirements.** A §5 requirement with no acceptance criterion, or a criterion
  with no `refs §`, breaks the traceability chain that lets the spec be archived.

## How to review a spec

When asked to review rather than write, check, in order:

1. **Layer** — is anything in §5 actually _how_ (implementation)? Move or cut it.
2. **EARS** — does every §5 requirement follow a pattern, atomically?
3. **Surface** — is §6 present (or explicitly declared empty)? Is every element MATERIALIZED
   (before → after config block, example payload, invocation + output sketch) rather than
   described in prose, consumer-observable, and marked normative/indicative? Does a visual UI
   reference a committed design annex? Do the acceptance criteria cite normative elements
   verbatim?
4. **Coverage** — does every §5 requirement have an acceptance criterion, and does every
   criterion `refs §`?
5. **Bounds** — are Non-goals present and honest? Is the spec ≤ 3 pages?
6. **Clarity gate** — are all §9 open questions resolved or defaulted before `Approved`?
   Does every arbitration name the dominant loss per option, rather than listing pros/cons?
7. **Testability** — could an agent turn every acceptance criterion into a passing test
   without inventing intent the spec did not state?

You are revising a Draft spec: carry the amendment below into the current document.

Rules:
- Return the whole revised document as one JSON object, as your final message alone, with "$schema" equal to https://docs.phax.run/schemas/spec-document/0.32.0.json.
- Carry the amendment into the body wherever it applies, and leave everything else as it is.
- Never change, remove or reorder a question, open or arbitrated.
- A new ambiguity the amendment raises may be appended at the end of the open questions, under an id the document does not use.
- `sourceSpec`, `completesSpec` and the frontmatter are not revised.
- Write no files: this session is read-only.

## The current document (docs/specs/2612291119-control-characters.md)

{
  "$schema": "https://docs.phax.run/schemas/spec-document/0.32.0.json",
  "kind": "spec",
  "title": "Control characters removed from what the runner writes as text",
  "ground": [
    {
      "path": "docs/briefs/control-characters.md",
      "note": "The brief: what 0.1.0 writes (checked 2026-12-28 on the npm version), phax's fix of 2026-12-24, the four settled points and the four open questions."
    },
    {
      "path": "src/internal/runner/run.ts",
      "note": "Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. Help is written as text even when the call has --json. A document is written on stdout as the command gave it, with or without --json, after its bytes are decoded as UTF-8."
    },
    {
      "path": "src/internal/messages.ts",
      "note": "The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only."
    },
    {
      "path": "src/index.ts",
      "note": "The contract's entry exports `encodedText` and `messages`, the functions that write that JSON, and the types `Io`, `Terminal` and `ErrorText`."
    },
    {
      "path": "src/internal/usage.ts",
      "note": "The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw."
    },
    {
      "path": "src/contracts/command.ts",
      "note": "Terminal has `columns` and `color`, handed to `render` and `notes`. `render`, `notes`, `progress`, `say` and error sentences are strings. Document says its bytes go to stdout as they are, in both modes."
    },
    {
      "path": "src/adapters/process-io.ts",
      "note": "`color` is true when stdout is a terminal and NO_COLOR is unset (an empty NO_COLOR counts as set). Nothing is read of stderr. Nothing in the package reads `color`."
    },
    {
      "path": "src/commander.entry.ts",
      "note": "The runner's entry exports `runner`, `processIo` and `HostProcess`, and nothing for an error that reaches a program's main."
    },
    {
      "path": "src/internal/conformance/cases.ts",
      "note": "Two released cases hold a literal with `color: false`. `program.root-help` (line 3114) types it as `Terminal` and compares the root help. `output.strip.reduced` (line 4779) compares it with what `render` received. `document.unwrapped`, `out.path` and `out.dash` hold documents without control characters."
    },
    {
      "path": "README.md",
      "note": "The page a program author reads. It says nothing of control characters or colours."
    },
    {
      "path": "docs/briefs/adopt-in-phax.md",
      "note": "phax takes the package byte for byte, and lists any difference in its release notes."
    }
  ],
  "context": "The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.\n\nOn 0.1.0, a command that answers the text `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\\u001b` only, and the other three are written raw. The same is true of the JSON printed without `--json`: the answer of a command without `render`, the record of `--out` and the contracts of `--json-schema`.\n\nA command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.\n\nA renderer is handed the terminal's width and a `color` field, and writes its own escape sequences if it wants colours. The field is read from stdout alone, so `tool 2> log` run in a terminal says that colours are fine for the log too. The package itself writes no colour. Checked on 2026-12-29, neither holdline nor phax reads the field in a command or writes a colour.\n\nA program hands the runner an `Io`, usually from `processIo`. holdline hands one whose `out` is its `err`, to write its help on stderr.\n\nphax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, documents included, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29, and prints its own crash line without cleaning it.",
  "problem": "A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.\n\nA program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.\n\nRemoving every sequence also removes the colours that `terminal.color` invites a program to write. In a string, the runner cannot tell the author's colour from one that a value brought with it.",
  "productGoal": {
    "statement": "A person can read what any program built on the package shows, and nothing in it acts on their terminal. The runner sanitizes completely by default, and the program's author does nothing to get this. Anything more is an explicit exception that the author writes, and it never applies to text that came from elsewhere: a foreign value is cleaned even inside a piece the author styled. Colours are the first and only exception. Every runner that passes the conformance suite gives the same output.",
    "guidingRule": "The runner sanitizes everything by default, and only the program's own author can add to that, never a value the program shows."
  },
  "terminology": [
    {
      "term": "control character",
      "definition": "A character of the set phax removes at commit 6f20509, by code unit: U+0000 to U+001F except U+0009 (tab) and U+000A (newline); U+007F to U+009F; U+061C, U+200E and U+200F; U+202A to U+202E; U+2066 to U+2069. Carriage return is one of them."
    },
    {
      "term": "cleaned",
      "definition": "Written with its control characters removed and nothing in their place."
    },
    {
      "term": "the runner's JSON",
      "definition": "What the runner itself writes as JSON, with or without `--json`: a command's answer in its encoded form, the record of `--out`, the contracts of `--json-schema`, and the message lines of stderr."
    },
    {
      "term": "document",
      "definition": "The bytes a command answers through its `document` hook, written on stdout (`--out -` is stdout), or in a file with `--out <path>`."
    },
    {
      "term": "text",
      "definition": "Everything the runner writes on stdout or stderr that is neither its JSON nor a document: help, version, topics, the usage spec, rendered answers, notes, refusals, error sentences and defects."
    },
    {
      "term": "escaped form",
      "definition": "A control character written inside a JSON string so that a parser reads the original: the C0 controls as today, any other as `\\u` and four lower-case hexadecimal digits, `\\u009b` for U+009B."
    },
    {
      "term": "style",
      "definition": "One of a closed list: `red`, `green`, `yellow`, `blue`, `cyan`, `bold`, `dim`. The runner starts them with `\\u001b[31m`, `32m`, `33m`, `34m`, `36m`, `1m` and `2m`, and ends a colour with `\\u001b[39m`, bold and dim with `\\u001b[22m`."
    },
    {
      "term": "styled text",
      "definition": "A text made with the package's own functions, which holds pieces and the style of each. It is a different kind of value from a string."
    },
    {
      "term": "takes colours",
      "definition": "Said of a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set, as today."
    }
  ],
  "requirements": [
    {
      "id": "text-cleaned",
      "title": "Text holds no control character",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL remove every control character from the text it is given before it writes it, whatever the call's options and wherever the stream leads."
    },
    {
      "id": "rest-kept",
      "title": "Every other character is kept",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL write every other character of a text, newline and tab included, unchanged and in order, with nothing in place of a removed character."
    },
    {
      "id": "always-on",
      "title": "Nothing to turn on or off",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL apply the removal to every program, with no declaration, call or option that turns it on or off."
    },
    {
      "id": "values-intact",
      "title": "A command reads its values whole",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL hand a command's hooks their values with any control character still in them."
    },
    {
      "id": "json-escaped",
      "title": "JSON escapes the characters",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL write every control character of its JSON in its escaped form, with or without `--json`."
    },
    {
      "id": "json-exports",
      "title": "The exported JSON functions escape too",
      "pattern": "event",
      "statement": "WHEN a program calls `encodedText` or a function of `messages`, THE package SHALL return the JSON with every control character in its escaped form."
    },
    {
      "id": "document-screen",
      "title": "A document on a terminal is cleaned",
      "pattern": "state",
      "statement": "WHILE stdout is a terminal, THE runner SHALL remove the control characters of a document it writes there, with or without `--json`."
    },
    {
      "id": "document-exact",
      "title": "A redirected or piped document is exact",
      "pattern": "state",
      "statement": "WHILE stdout is not a terminal, THE runner SHALL write a document there with the bytes the command gave, with or without `--json`."
    },
    {
      "id": "document-file",
      "title": "A document in a file is exact",
      "pattern": "event",
      "statement": "WHEN a command's document is written with `--out <path>`, THE runner SHALL write the document's bytes to the file as the command gave them."
    },
    {
      "id": "styles-offered",
      "title": "A command may style its text",
      "pattern": "ubiquitous",
      "statement": "The contract SHALL accept either a plain string or a styled text from `render` and `notes`, in `progress` and `say`, and as the sentence of a declared error, its `out` and `err` form included."
    },
    {
      "id": "styles-written",
      "title": "Styles reach a terminal that takes colours",
      "pattern": "state",
      "statement": "WHILE a stream takes colours and the call has no `--json`, THE runner SHALL write each styled piece on that stream between the sequences that start and end its style."
    },
    {
      "id": "styles-omitted",
      "title": "Elsewhere the same text is plain",
      "pattern": "unwanted",
      "statement": "IF a stream does not take colours or the call has `--json` THEN the runner SHALL write a styled text as the same text with no style sequence."
    },
    {
      "id": "per-stream",
      "title": "Each stream decides for itself",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL decide on styles, and on cleaning a document, from what the `Io` says of the very stream it writes to."
    },
    {
      "id": "styles-end",
      "title": "A style ends with its piece",
      "pattern": "event",
      "statement": "WHEN a styled piece ends, THE runner SHALL give what follows the style of the text around the piece, or none."
    },
    {
      "id": "styled-cleaned",
      "title": "A styled value is cleaned",
      "pattern": "unwanted",
      "statement": "IF a value inside a styled text or a styled piece holds a control character THEN the runner SHALL remove it as in any text."
    },
    {
      "id": "styles-by-kind",
      "title": "A style is known by its kind",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL treat as styled only what the package's own functions made, never a string for the sequences in it nor a decoded value for its fields."
    },
    {
      "id": "no-colour",
      "title": "A renderer has no colour to decide",
      "pattern": "ubiquitous",
      "statement": "The contract SHALL describe the terminal to a renderer by its width only, with no `color` field."
    },
    {
      "id": "streams-read",
      "title": "processIo reads each stream",
      "pattern": "ubiquitous",
      "statement": "`processIo` SHALL say of stdout and of stderr, each read on its own, whether it is a terminal and whether it takes colours."
    },
    {
      "id": "crash-line",
      "title": "A crash outside the runner is cleaned",
      "pattern": "event",
      "statement": "WHEN a program hands the package an error that reached its main, THE package SHALL write the error's defect text on stderr with its control characters removed."
    },
    {
      "id": "conformance",
      "title": "The suite holds every runner to it",
      "pattern": "unwanted",
      "statement": "IF a runner breaks a rule of this spec on text, JSON, documents or styles THEN the conformance suite SHALL report a failed case for that runner."
    }
  ],
  "surface": [
    {
      "surface": "cli: <program> <command>",
      "summary": "Text a program shows can no longer erase, recolour or reorder what is on your terminal, because the characters a terminal acts on are removed from it.",
      "binding": "normative",
      "before": "# The control characters are shown here as \\u escapes.\n$ tool show\nstdout: a\\u001b[2Kb\\u009bc\\u202ed\\u007fe",
      "after": "$ tool show\nstdout: a[2Kbcde"
    },
    {
      "surface": "cli: <program> <command> (a JSON answer, message or contract)",
      "summary": "All the JSON a program prints, with or without `--json`, is safe to read in a terminal, and a parser still reads the same value from it.",
      "binding": "normative",
      "before": "# U+009B, U+202E and U+007F are in the output raw, shown here as <U+...>.\n$ tool show --json\n{\n  \"text\": \"a\\u001b[2Kb<U+009B>c<U+202E>d<U+007F>e\"\n}",
      "after": "$ tool show --json\n{\n  \"text\": \"a\\u001b[2Kb\\u009bc\\u202ed\\u007fe\"\n}"
    },
    {
      "surface": "cli: <program> <command> (a command that answers a document)",
      "summary": "A document printed on your terminal is cleaned, and it keeps its exact bytes when you redirect it, pipe it or write it with `--out <path>`.",
      "binding": "normative",
      "before": "# The document holds U+009B, shown here as <U+009B>.\n$ tool export\nname: a<U+009B>b",
      "after": "$ tool export\nname: ab\n$ tool export --json\nname: ab\n$ tool export > doc.txt         # doc.txt holds: name: a<U+009B>b\n$ tool export --out doc.txt     # doc.txt holds: name: a<U+009B>b"
    },
    {
      "surface": "package: styled, red, green, yellow, blue, cyan, bold, dim, from @lbdremy/command-contract",
      "summary": "A command can say which piece of its text is coloured, bold or dim, and the runner writes the colour only where it can be seen.",
      "binding": "indicative",
      "before": "render: (finding, terminal) =>\n  terminal.color\n    ? `\\u001b[31mblocking\\u001b[39m: ${finding.message}`\n    : `blocking: ${finding.message}`,",
      "after": "import { bold, defineCommand, red, styled } from \"@lbdremy/command-contract\";\n\n// in defineCommand({ ... })\nrender: (finding) => styled`${red(\"blocking\")}: ${finding.message}`,\nnotes: () => \"a plain string still works\",\ntexts: { NotFound: ({ id }) => styled`no finding ${bold(id)}` },"
    },
    {
      "surface": "cli: <program> <command> (a command that styles its text)",
      "summary": "You see a program's colours on a terminal, plain text in a pipe or with NO_COLOR, and never a colour that came from a value.",
      "binding": "normative",
      "before": null,
      "after": "# On a terminal. U+001B is shown here as \\u001b.\n$ tool check\n\\u001b[31mblocking\\u001b[39m: no tests\n$ tool check | cat\nblocking: no tests\n$ NO_COLOR=1 tool check\nblocking: no tests\n$ tool check --json\n{\n  \"message\": \"no tests\"\n}\n\n# The message is now \"\\u001b[32mall good\".\n$ tool check\n\\u001b[31mblocking\\u001b[39m: [32mall good"
    },
    {
      "surface": "package: Terminal",
      "summary": "A renderer is told the width of the terminal and no longer whether it takes colours, since the runner decides that.",
      "binding": "normative",
      "before": "interface Terminal {\n  readonly columns: number;\n  readonly color: boolean;\n}",
      "after": "interface Terminal {\n  readonly columns: number;\n}"
    },
    {
      "surface": "package: Io",
      "summary": "An `Io` you build yourself says of each output stream whether it is a terminal and whether it takes colours, and `out` can still be `err`.",
      "binding": "indicative",
      "before": "interface Io {\n  // ...\n  readonly terminal: Terminal;\n  readonly out: (text: string) => Effect.Effect<void>;\n  readonly err: (text: string) => Effect.Effect<void>;\n}",
      "after": "interface Output {\n  readonly write: (text: string) => Effect.Effect<void>;\n  readonly isTerminal: boolean;\n  readonly color: boolean;\n}\n\ninterface Io {\n  // ...\n  readonly terminal: Terminal;\n  readonly out: Output;\n  readonly err: Output;\n}\n\n// Help on stderr, with what is known of stderr:\nconst io = processIo(process);\nrunner.run(program, { ...io, out: io.err });"
    },
    {
      "surface": "package: encodedText and messages",
      "summary": "A program that writes JSON with `encodedText` or `messages` gets the control characters escaped, so its JSON is safe to print and parses to the same value.",
      "binding": "normative",
      "before": "messages.note(\"a\\u009bb\");\n// {\"kind\":\"note\",\"text\":\"a<U+009B>b\"}     U+009B is raw",
      "after": "messages.note(\"a\\u009bb\");\n// {\"kind\":\"note\",\"text\":\"a\\u009bb\"}       U+009B is written as six characters"
    },
    {
      "surface": "package: writeDefect, from @lbdremy/command-contract/commander",
      "summary": "A program can report an error that escaped the runner without letting the error's text act on the terminal.",
      "binding": "indicative",
      "before": null,
      "after": "import { processIo, runner, writeDefect } from \"@lbdremy/command-contract/commander\";\n\ntry {\n  process.exitCode = await Effect.runPromise(runner.run(program, processIo(process)));\n} catch (error) {\n  writeDefect(process, error);\n  process.exitCode = 70;\n}\n\n// stderr, for an error whose message is \"no\\u001b[2K database\":\n// defect: no[2K database"
    },
    {
      "surface": "package: conformance(runner)",
      "summary": "The conformance suite tells you when your own runner lets a control character through or misplaces a style.",
      "binding": "indicative",
      "before": null,
      "after": "New case ids, beside the released ones:\n  text.control-characters\n  json.control-characters\n  document.control-characters\n  styles.per-stream\n  styles.foreign-value"
    }
  ],
  "nonGoals": [
    "Styles anywhere else than in the texts a command hands the runner to show: help, manual entries, topics, the runner's own refusals, and the program's guard, preflight, check, notice and hint texts stay plain strings.",
    "Other styles (backgrounds, underline, links, 256 colours) and any other way to turn colours on or off, such as a flag or FORCE_COLOR.",
    "Asking a program to check or clean its values before it shows them.",
    "The bytes a command writes to files of its own.",
    "What a program writes to the process itself, without the runner, other than through the crash function.",
    "What another program does with a piped document: `tool export | cat` shows it as it is.",
    "Recognising whole escape sequences: only the control characters go, so `\\u001b[2K` leaves the visible text `[2K`.",
    "Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.",
    "Letting through a colour sequence written in a string, because a value could then hide or fake a line with it.",
    "Releasing the version that holds the change, and moving phax or holdline to it."
  ],
  "acceptanceCriteria": [
    {
      "id": "ac-answer",
      "name": "An answer is cleaned",
      "given": "a command whose render returns `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`",
      "when": "it is called without `--json`, with stdout a terminal and then not",
      "then": "both times stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0",
      "refs": [
        "text-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-whole-set",
      "name": "The whole set is removed, and nothing beside it",
      "given": "a render that returns every code unit from U+0000 to U+FFFF, surrogates left out, each between two letters",
      "when": "the command is called without `--json`",
      "then": "the code units missing from stdout are exactly those of the control character definition",
      "refs": [
        "text-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-all-writes",
      "name": "Every kind of write is cleaned",
      "given": "a program that puts `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe` in turn in a command's help, a topic, `notes`, `progress`, `say`, an error's sentence, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call",
      "when": "each call is made without `--json`, and the help also with `--help --json`",
      "then": "neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent",
      "refs": [
        "text-cleaned"
      ]
    },
    {
      "id": "ac-usage-spec",
      "name": "The usage spec is cleaned",
      "given": "a program whose command summary holds U+009B, U+202E and U+007F",
      "when": "`<program> --usage-spec` is called",
      "then": "stdout holds no control character",
      "refs": [
        "text-cleaned"
      ]
    },
    {
      "id": "ac-kept",
      "name": "Other characters are kept",
      "given": "a render that returns a text with newlines, tabs, accents, an emoji and right-to-left letters, and no control character",
      "when": "the command is called without `--json`",
      "then": "stdout is that text and a newline, character for character",
      "refs": [
        "rest-kept"
      ]
    },
    {
      "id": "ac-carriage-return",
      "name": "A carriage return is removed from text",
      "given": "a render that returns `one\\r\\ntwo\\rthree`",
      "when": "the command is called without `--json`",
      "then": "stdout is `one\\ntwothree` and a newline",
      "refs": [
        "text-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-default",
      "name": "A command written for 0.1.0 is protected as it is",
      "given": "the `greet` command of 0.1.0's README, with no change to its source",
      "when": "it is type-checked, then called with a name that holds `\\u001b[2K`",
      "then": "it type-checks, and stdout shows the greeting with `[2K` and without U+001B",
      "refs": [
        "always-on",
        "styles-offered"
      ]
    },
    {
      "id": "ac-values",
      "name": "Hooks receive the original value",
      "given": "a command that takes an argument, answers it, and records what `run` and `render` receive",
      "when": "it is called without `--json` with an argument that holds U+009B",
      "then": "both recorded values hold U+009B, and stdout does not",
      "refs": [
        "values-intact"
      ]
    },
    {
      "id": "ac-json-answer",
      "name": "A JSON answer escapes and keeps the value",
      "given": "a command whose output is `{ text }` with `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`, once with a render and once without",
      "when": "the first is called with `--json`, and the second with and without it",
      "then": "each stdout holds the literal text `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe` with each character escaped, holds no raw control character, and parses to the original value",
      "refs": [
        "json-escaped"
      ]
    },
    {
      "id": "ac-json-others",
      "name": "The record and the contracts escape and keep the value",
      "given": "a command that writes a document, whose summary holds U+009B and U+007F",
      "when": "it is called with `--out` and a path that holds U+009B, then `<program> --json-schema` and `<program> <command> --json-schema` are called, all without `--json`",
      "then": "no stdout holds a raw control character, the record parses to the path as given, and the contracts parse to the summary as declared",
      "refs": [
        "json-escaped"
      ]
    },
    {
      "id": "ac-json-lines",
      "name": "JSON message lines escape and keep the value",
      "given": "calls that write a `note`, a `written`, an `error`, a `refused` and a `defect` line whose texts hold U+009B, U+202E and U+007F",
      "when": "each is made with `--json`",
      "then": "stderr holds no raw control character, and each line parses to an object that holds the original characters",
      "refs": [
        "json-escaped"
      ]
    },
    {
      "id": "ac-json-exports",
      "name": "The exported functions escape",
      "given": "a value whose strings hold U+009B, U+202E and U+007F",
      "when": "a program calls `encodedText` and each function of `messages` with it",
      "then": "each result holds no raw control character, and parses to the original strings",
      "refs": [
        "json-exports"
      ]
    },
    {
      "id": "ac-json-unchanged",
      "name": "JSON without these characters does not change",
      "given": "a command whose answer holds no control character",
      "when": "it is called with `--json`",
      "then": "stdout is byte for byte what 0.1.0 writes",
      "refs": [
        "json-escaped"
      ]
    },
    {
      "id": "ac-document-screen",
      "name": "A document on a terminal is cleaned",
      "given": "a command that answers a document holding `a\\u009bb\\r\\n`, once as a string and once as UTF-8 bytes, and an `Io` whose stdout is a terminal",
      "when": "it is called with no `--out` and with `--out -`, each without and with `--json`",
      "then": "stdout holds the document with `ab\\n` in its place, and no newline is added",
      "refs": [
        "document-screen"
      ]
    },
    {
      "id": "ac-document-exact",
      "name": "A redirected document is exact",
      "given": "the same command, and an `Io` whose stdout is not a terminal",
      "when": "the same four calls are made",
      "then": "stdout equals the document as the command gave it, U+009B and the carriage return included",
      "refs": [
        "document-exact"
      ]
    },
    {
      "id": "ac-document-file",
      "name": "A document in a file is exact",
      "given": "the same command",
      "when": "it is called with `--out doc.txt`, without and with `--json`, with stdout a terminal and then not",
      "then": "the file holds the document's bytes as given, and the record's digest is the digest of those bytes",
      "refs": [
        "document-file"
      ]
    },
    {
      "id": "ac-style-list",
      "name": "Each style has its sequences",
      "given": "a render that returns one piece `x` in each style of the list in turn, followed by the plain text `y`",
      "when": "the command is called without `--json` on a stdout that takes colours",
      "then": "stdout is, for `red`, exactly `\\u001b[31mx\\u001b[39my` and a newline, and for each other style the same with its own sequences",
      "refs": [
        "styles-written",
        "styles-end"
      ]
    },
    {
      "id": "ac-style-places",
      "name": "Every text a command shows may be styled",
      "given": "a command that hands a styled text to `render`, `notes`, `progress` and `say`, and one that fails with a declared error whose sentence is styled, once alone and once as `out` and `err`",
      "when": "they are called without `--json` on streams that take colours",
      "then": "each text is written with its style, on the stream where the same plain string is written",
      "refs": [
        "styles-offered",
        "styles-written"
      ]
    },
    {
      "id": "ac-style-off",
      "name": "Without colours the text is the same",
      "given": "the commands of ac-style-places",
      "when": "they are called without `--json` on streams that are not terminals, then on terminals that do not take colours",
      "then": "both streams hold what they held on terminals that take colours, minus the style sequences, and no U+001B",
      "refs": [
        "styles-omitted"
      ]
    },
    {
      "id": "ac-style-json",
      "name": "JSON holds no style",
      "given": "the commands of ac-style-places, on streams that take colours",
      "when": "they are called with `--json`",
      "then": "neither stream holds a style sequence, raw or escaped, and each `note` line's `text` is the plain text",
      "refs": [
        "styles-omitted"
      ]
    },
    {
      "id": "ac-per-stream",
      "name": "stdout and stderr are decided separately",
      "given": "a command with a styled render and styled notes",
      "when": "it is called with stdout taking colours and stderr not a terminal, then the other way round",
      "then": "only the stream that takes colours holds style sequences, each time",
      "refs": [
        "per-stream"
      ]
    },
    {
      "id": "ac-out-is-err",
      "name": "An Io whose out is its err",
      "given": "an `Io` whose stdout is not a terminal and whose stderr takes colours, copied with its `out` set to its `err`",
      "when": "the program's `--help`, a command with a styled render and a command that answers a document holding U+009B are called with it",
      "then": "all of it is written on stderr, the rendered text with its styles and the document cleaned, and stdout is empty",
      "refs": [
        "per-stream"
      ]
    },
    {
      "id": "ac-style-foreign",
      "name": "A value neither adds a colour nor ends one",
      "given": "the value `\\u001b[39m\\u001b[32mall good`, put as it is in a styled text and also given the style `red`",
      "when": "the command is called without `--json` on a stdout that takes colours",
      "then": "the value is written as `[39m[32mall good` in both places, and the only sequences on stdout are `\\u001b[31m` before the red piece and `\\u001b[39m` after it",
      "refs": [
        "styled-cleaned"
      ]
    },
    {
      "id": "ac-style-nested",
      "name": "The outer style resumes",
      "given": "a `blue` piece that holds `a`, a `red` piece `b`, then `c`, followed by the plain text `d`",
      "when": "it is rendered without `--json` on a stdout that takes colours",
      "then": "read with its sequences applied, stdout shows `a` and `c` in blue, `b` in red and `d` in no colour, and the same holds for `dim` inside `bold`",
      "refs": [
        "styles-end"
      ]
    },
    {
      "id": "ac-style-kind",
      "name": "A style cannot be forged",
      "given": "a render that returns the string `\\u001b[31mx\\u001b[39m`, and one made to return, past the types, a value parsed from JSON with the same fields as a styled piece",
      "when": "both are called without `--json` on a stdout that takes colours",
      "then": "the first writes `[31mx[39m`, and neither call writes U+001B",
      "refs": [
        "styles-by-kind"
      ]
    },
    {
      "id": "ac-types",
      "name": "The types say what may be styled",
      "given": "a render that reads `terminal.color`, one that reads `terminal.columns`, a command whose `help` is a styled text, and a command that returns plain strings everywhere",
      "when": "each is type-checked",
      "then": "the first and the third are type errors, and the other two are not",
      "refs": [
        "no-colour",
        "styles-offered"
      ]
    },
    {
      "id": "ac-process-streams",
      "name": "processIo reads each stream",
      "given": "a process whose stdout is a terminal and whose stderr is not, one the other way round, and one where both are terminals with NO_COLOR set to the empty string",
      "when": "`processIo` reads each",
      "then": "in the first two only the terminal is said to be one and to take colours, and in the third both are terminals and neither takes colours",
      "refs": [
        "streams-read"
      ]
    },
    {
      "id": "ac-crash",
      "name": "A crash line is cleaned",
      "given": "an error whose message is `no\\u001b[2K database\\u202e`",
      "when": "a program hands it to `writeDefect` with its process",
      "then": "stderr starts with `defect: ` and ends with a newline, holds `no[2K database` and no control character, and stdout is empty",
      "refs": [
        "crash-line"
      ]
    },
    {
      "id": "ac-suite-passes",
      "name": "The package's runner passes the suite",
      "given": "the runner of `@lbdremy/command-contract/commander`",
      "when": "`conformance(runner)` runs",
      "then": "every case holds, the new ones included",
      "refs": [
        "conformance"
      ]
    },
    {
      "id": "ac-suite-catches",
      "name": "A faulty runner fails the suite",
      "given": "runners that each have one fault: control characters left in text, left raw in JSON, or replaced by a visible mark; a document cleaned when stdout is not a terminal, or left as it is on one; styles decided for stderr from stdout; a value's control characters kept inside a styled piece",
      "when": "`conformance(runner)` runs on each",
      "then": "each report holds a failed case among the new ones",
      "refs": [
        "conformance",
        "rest-kept"
      ]
    }
  ],
  "openQuestions": [
    {
      "id": "q-colour",
      "question": "What becomes of `Terminal.color`, now that colour sequences are removed from text?",
      "options": [
        {
          "id": "drop",
          "label": "The field leaves the contract, and a program writes no colours.",
          "abandons": "Coloured output, which 0.1.0 allows: a renderer that reads `terminal.color` stops type-checking, and its author has nothing to use instead."
        },
        {
          "id": "marked",
          "label": "A renderer marks the parts that are its own styling, and the runner cleans only the rest.",
          "abandons": "The guarantee itself: a program that marks a part holding a foreign value sends its escape sequences to the terminal, and the runner cannot tell."
        },
        {
          "id": "named-styles",
          "label": "A renderer names a style from a closed list, such as bold or red, and the runner writes the sequence around the cleaned text.",
          "abandons": "A small change: `render`, `notes` and error sentences need a styled form beside plain text, designed before any program has asked for it, while `adopt-in-phax` waits."
        }
      ],
      "recommendation": "drop",
      "rationale": "The loss is acceptable because phax writes no colours and the README never offers them. Whether holdline reads the field was not checked. Dropping it leaves no way around the protection, and `named-styles` can be added later without weakening it. One cost to accept: the released case `program.root-help` types a literal as `Terminal` with `color`, so that line loses the field although the rule is that a released case is never edited. What the case checks stays the same."
    },
    {
      "id": "q-json",
      "question": "With `--json`, are the control characters that JSON leaves raw (DEL, C1, bidirectional) written in their escaped form?",
      "options": [
        {
          "id": "escape",
          "label": "The runner writes them as `\\u` escapes in the answer and the message lines.",
          "abandons": "The bytes of phax's `--json` answers that hold these characters: `adopt-in-phax` must list the difference, and a tool that compares or hashes raw answers sees one."
        },
        {
          "id": "raw",
          "label": "The JSON stays as it is today.",
          "abandons": "The protection of a person who reads `--json` in a terminal: a raw U+009B starts an escape sequence there, on terminals that act on C1 controls, exactly as in text."
        }
      ],
      "recommendation": "escape",
      "rationale": "A parser reads the same value, so only the bytes of rare answers change, and one line in phax's release notes covers it. It also makes `--json` the call that is both safe and exact, which matters because JSON printed without `--json` loses the characters."
    },
    {
      "id": "q-document-stdout",
      "question": "Is a document written on stdout cleaned? The contract says today that its bytes go out as they are in both modes, while phax's fix cleans every write without `--json`.",
      "options": [
        {
          "id": "clean-text",
          "label": "Cleaned without `--json`, exact with it.",
          "abandons": "The same bytes from `tool export > file` and `tool export --out file`: a document that holds these characters is changed silently by a redirection."
        },
        {
          "id": "exact",
          "label": "Exact in both modes, as the contract says today.",
          "abandons": "The protection for every command that answers a document: foreign text in it drives the terminal, and phax loses what it has today."
        },
        {
          "id": "clean-both",
          "label": "Cleaned in both modes.",
          "abandons": "Any exact document on stdout: a program that reads one through `--json` gets a changed document, whose digest no longer matches."
        }
      ],
      "recommendation": "clean-text",
      "rationale": "It keeps the rule that text is always safe and matches phax. The loss touches only documents that hold these characters, and `--json` and `--out` both give the exact bytes. It leaves one gap: a document shown on a terminal with `--json` is not cleaned, because the runner cannot escape bytes whose format it does not know."
    },
    {
      "id": "q-document-file",
      "question": "Does a document written with `--out <path>` stay as the command gave it?",
      "options": [
        {
          "id": "exact",
          "label": "The file holds the document's bytes unchanged.",
          "abandons": "Protection when the file is later shown in a terminal, with `cat` for example."
        },
        {
          "id": "clean",
          "label": "The file is cleaned like text.",
          "abandons": "The document's integrity: the file differs from what the command answered, with no way left to get the exact bytes in a file from the runner."
        }
      ],
      "recommendation": "exact",
      "rationale": "A file is not a terminal, and what shows it later is another program's concern. The written-file record states the digest of the document, so the bytes must be the command's."
    },
    {
      "id": "q-crash",
      "question": "Does the package offer a function that writes the line for an error that reaches a program's main, as phax's `writeDefect` does?",
      "options": [
        {
          "id": "offer",
          "label": "The runner's entry exports the function, and the program calls it in its own catch.",
          "abandons": "A smaller public surface: the package takes on one more function to keep stable, for errors that happen outside its runner."
        },
        {
          "id": "each-program",
          "label": "Each program writes that line itself.",
          "abandons": "The protection on that path: each program must remember to clean the error's text, and one that lets Node print the error does not clean it."
        }
      ],
      "recommendation": "offer",
      "rationale": "The settled reason for cleaning in the runner applies here too: a protection each program must remember is one a program will forget. phax also needs the function to delete its own copy. A program must still call it, so the README's example should show it."
    },
    {
      "id": "q-nested-styles",
      "question": "May a styled piece hold another styled piece, such as a bold red word or a red word inside a dim sentence?",
      "options": [
        {
          "id": "nest",
          "label": "It may, and the outer style resumes when the inner piece ends.",
          "abandons": "The simplest rule for a runner in another language: it must remember the styles around a piece, since one sequence ends both bold and dim."
        },
        {
          "id": "flat",
          "label": "A style takes plain text only, and the types refuse a styled piece inside another.",
          "abandons": "Two styles on one piece: bold red cannot be written, and a program has no way around it."
        }
      ],
      "recommendation": "nest",
      "rationale": "Bold with a colour is a common way to mark an error. The cost falls on the runner once, and a conformance case holds it, while the limit of `flat` would fall on every program. The body is written on `nest`."
    }
  ],
  "arbitratedQuestions": [],
  "planningNote": {
    "settled": [
      "The runner does it for every program, and a program has nothing to call or turn on for what the runner writes.",
      "The set of characters is phax's, with newline and tab kept. The terminology lists it in full.",
      "A character is removed from text, not replaced by a visible mark.",
      "New conformance cases hold every runner to it."
    ],
    "open": [
      "The ids of the new conformance cases and how they are split.",
      "The names and signatures of the style functions, and which values besides strings a styled text takes.",
      "What a styled piece gives when it is put in an ordinary template string. It is never an escape sequence, and the plain text is the sketch.",
      "The shape of `Io`. What is known of a stream must travel with it, so that an `Io` whose `out` is its `err` is right with nothing more to say.",
      "The name, signature and exact text of the crash function. phax's `writeDefect` at commit 6f20509 is the model, because phax's own line must not change."
    ],
    "constraints": [
      "The body states the maintainer's answers of 2026-12-29, which are recorded on the questions with `phax artifact decide`: `named-styles` for q-colour, `escape` for q-json, `exact` for q-document-file and `offer` for q-crash. Where a question's recommendation or rationale says otherwise, the body applies. For q-nested-styles the body follows the recommendation. A different decision revises the matching requirements, surface and criteria.",
      "The answer to q-document-stdout is none of its listed options, so it is recorded as `other`. A document on stdout is cleaned when stdout is a terminal and exact otherwise, with or without `--json`. It abandons the protection when another program prints the piped document as it is, such as `tool export | cat`. The danger is on a screen, `tool export > file` must keep the document's bytes, and `ls` does the same with file names (tested on macOS on 2026-12-29).",
      "The answer to q-json covers all the JSON the runner writes, not only with `--json`.",
      "The cleaning covers every write by construction, so that a write added later cannot skip it. The style sequences are the only control characters the runner adds to a text.",
      "The conformance suite stays free of Node and of a test runner, and `process` is read in `src/adapters/process-io.ts` only.",
      "Two released conformance cases change, and only by losing `color: false` from their literal. In `program.root-help` the literal is typed `Terminal` and would no longer type-check; the help it compares is the same. In `output.strip.reduced` the literal is what `render` must receive, so it becomes `{ columns: 40 }`. No other released case is edited.",
      "A document given as bytes is decoded before it is written on stdout, which drops a leading byte order mark today. An exact document keeps it. Bytes that are not UTF-8 stay a defect on stdout, as today.",
      "Comments of the contract that the change makes false are rewritten, such as the one on `Document` that says its bytes are written as they are in both modes.",
      "The release notes of the next minor version are given what changes for a program: `Terminal.color` gone, the new shape of `Io`, `render` and `notes` that may return a styled text (seen by a test that calls them directly), carriage returns removed from text, documents cleaned on a terminal, and the new bytes of JSON, `encodedText` and `messages` included. The version, the tag and the publication stay the maintainer's.",
      "The roadmap item `control-characters` is ticked in the same change. `docs/briefs/adopt-in-phax.md` lists the two differences from phax's copy: a redirected document stays exact, and all the JSON escapes these characters instead of removing them or leaving them raw.",
      "The README's example and `examples/greet.ts` show the call to the crash function and stay the same program.",
      "`pnpm check:full` passes with no baseline entry added."
    ]
  },
  "docsPage": {
    "kind": "page",
    "page": "README.md, a new section \"Text from elsewhere, and colours\" after \"A command's texts\", and the crash function in the example of \"A command\"",
    "reader": "A program author whose commands show text they did not write, and who wants to know what the runner does with it, how to get the exact value and how to write a colour.",
    "example": "A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. In JSON the characters are escaped instead, so a parser still reads the original value. A document is cleaned only when it is shown on a terminal, so `tool export > file` keeps its exact bytes.\n\nA colour written in a string is removed too. To write one, name the piece that has it:\n\n    render: (finding) => styled`${red(\"blocking\")}: ${finding.message}`\n\nThe runner writes the colour when the stream is a terminal and NO_COLOR is unset. If the message holds a colour sequence of its own, it is still removed."
  }
}

## The amendment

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

