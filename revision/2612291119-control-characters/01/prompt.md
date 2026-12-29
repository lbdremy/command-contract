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
      "note": "Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. A document is written on stdout as the command gave it, with or without --json."
    },
    {
      "path": "src/internal/messages.ts",
      "note": "The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only."
    },
    {
      "path": "src/internal/usage.ts",
      "note": "The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw."
    },
    {
      "path": "src/contracts/command.ts",
      "note": "Terminal has `columns` and `color`, handed to `render` and `notes`. Document says its bytes go to stdout as they are, in both modes."
    },
    {
      "path": "src/adapters/process-io.ts",
      "note": "`color` is true when stdout is a terminal and NO_COLOR is unset. Nothing in the package reads it."
    },
    {
      "path": "src/commander.entry.ts",
      "note": "The runner's entry exports `runner`, `processIo` and `HostProcess`, and nothing for an error that reaches a program's main."
    },
    {
      "path": "src/internal/conformance/cases.ts",
      "note": "The released cases. `program.root-help` holds a literal typed `Terminal` with `color`. `document.unwrapped` and `out.path` hold documents without control characters."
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
  "context": "The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.\n\nOn 0.1.0, a command that answers the text `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\\u001b` only, and the other three are written raw.\n\nA command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.\n\nA renderer is handed the terminal's width and a `color` field, which says whether the terminal takes colours. The package itself writes no colour.\n\nphax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29.",
  "problem": "A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.\n\nA program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.",
  "productGoal": {
    "statement": "A person can read what any program built on the package writes as text, and nothing in it acts on their terminal. The program's author does nothing to get this, and every runner that passes the conformance suite gives the same text.",
    "guidingRule": "A value a program shows is read by the person, never obeyed by their terminal."
  },
  "terminology": [
    {
      "term": "control character",
      "definition": "A character of the set phax removes at commit 6f20509: the C0 controls (U+0000 to U+001F) except newline and tab, DEL (U+007F), the C1 controls (U+0080 to U+009F) and the bidirectional controls (U+202E among them). Carriage return is one of them."
    },
    {
      "term": "text",
      "definition": "Everything the runner writes on stdout or stderr for a call without `--json`. JSON printed by such a call is text too: the answer of a command without `render`, the record of `--out`, and the contracts of `--json-schema`."
    },
    {
      "term": "runner-encoded JSON",
      "definition": "What the runner itself writes as JSON for a call with `--json`: the answer on stdout and the message lines on stderr. A document is not part of it, because the command wrote its bytes."
    },
    {
      "term": "document",
      "definition": "The bytes a command answers through its `document` hook, written on stdout, or in a file with `--out <path>`."
    },
    {
      "term": "escaped form",
      "definition": "A character written inside a JSON string as JSON allows, `\\u009b` for U+009B, so that a parser reads the original character."
    }
  ],
  "requirements": [
    {
      "id": "text-cleaned",
      "title": "Text holds no control character",
      "pattern": "state",
      "statement": "WHILE a call is run without `--json`, THE runner SHALL remove every control character from everything it writes on stdout and stderr."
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
      "pattern": "state",
      "statement": "WHILE a call is run with `--json`, THE runner SHALL write every control character of the runner-encoded JSON in its escaped form."
    },
    {
      "id": "document-text",
      "title": "A document on stdout is text",
      "pattern": "event",
      "statement": "WHEN a command answers a document on stdout without `--json`, THE runner SHALL remove the document's control characters as it does for any text."
    },
    {
      "id": "document-json",
      "title": "A document under --json is exact",
      "pattern": "event",
      "statement": "WHEN a command answers a document on stdout with `--json`, THE runner SHALL write the document's bytes as the command gave them."
    },
    {
      "id": "document-file",
      "title": "A document in a file is exact",
      "pattern": "event",
      "statement": "WHEN a command's document is written with `--out <path>`, THE runner SHALL write the document's bytes to the file as the command gave them."
    },
    {
      "id": "no-colour",
      "title": "A renderer is offered no colour",
      "pattern": "ubiquitous",
      "statement": "The contract SHALL describe the terminal to a renderer by its width only, with no `color` field."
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
      "statement": "IF a runner writes a control character that this spec removes or escapes THEN the conformance suite SHALL report a failed case for that runner."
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
      "surface": "cli: <program> <command> --json",
      "summary": "A JSON answer or message is safe to read in a terminal, and a parser still reads the same value from it.",
      "binding": "normative",
      "before": "# U+009B, U+202E and U+007F are in the output raw, shown here as <U+...>.\n$ tool show --json\n{\n  \"text\": \"a\\u001b[2Kb<U+009B>c<U+202E>d<U+007F>e\"\n}",
      "after": "$ tool show --json\n{\n  \"text\": \"a\\u001b[2Kb\\u009bc\\u202ed\\u007fe\"\n}"
    },
    {
      "surface": "cli: <program> <command> (a command that answers a document)",
      "summary": "A document printed on your terminal is cleaned like any other text, and `--json` or `--out <path>` gives you its exact bytes.",
      "binding": "normative",
      "before": "# The document holds U+009B, shown here as <U+009B>.\n$ tool export\nname: a<U+009B>b\n$ tool export --json\nname: a<U+009B>b\n$ tool export --out doc.txt   # doc.txt holds: name: a<U+009B>b",
      "after": "$ tool export\nname: ab\n$ tool export --json\nname: a<U+009B>b\n$ tool export --out doc.txt   # doc.txt holds: name: a<U+009B>b"
    },
    {
      "surface": "package: Terminal",
      "summary": "A renderer is told the width of the terminal and no longer whether it takes colours, since colour sequences are removed from text.",
      "binding": "normative",
      "before": "interface Terminal {\n  readonly columns: number;\n  readonly color: boolean;\n}",
      "after": "interface Terminal {\n  readonly columns: number;\n}"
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
      "summary": "The conformance suite tells you when your own runner lets a control character through.",
      "binding": "indicative",
      "before": null,
      "after": "New case ids, beside the released ones:\n  text.control-characters\n  json.control-characters\n  document.control-characters"
    }
  ],
  "nonGoals": [
    "Asking a program to check or clean its values before it shows them.",
    "The bytes a command writes to files of its own.",
    "What a program writes to the process itself, without the runner, other than through the crash function.",
    "Recognising whole escape sequences: only the control characters go, so `\\u001b[2K` leaves the visible text `[2K`.",
    "Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.",
    "Letting colour sequences through, because a value could then hide or fake a line with them.",
    "Keeping the exact value in JSON printed without `--json`: it is text, so the characters are removed from it. `--json` gives the exact answer.",
    "Releasing the version that holds the change, and moving phax or holdline to it."
  ],
  "acceptanceCriteria": [
    {
      "id": "ac-answer",
      "name": "An answer is cleaned",
      "given": "a command whose render returns `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`",
      "when": "it is called without `--json`",
      "then": "stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0",
      "refs": [
        "text-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-all-writes",
      "name": "Every kind of write is cleaned",
      "given": "a program that puts `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe` in turn in a command's help, a topic, `notes`, `progress`, `say`, an error's sentence, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call",
      "when": "each call is made without `--json`",
      "then": "neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent",
      "refs": [
        "text-cleaned"
      ]
    },
    {
      "id": "ac-printed-specs",
      "name": "The printed contracts and usage spec are cleaned",
      "given": "a program whose command summary and output description hold U+009B, U+202E and U+007F",
      "when": "`<program> --json-schema`, `<program> <command> --json-schema` and `<program> --usage-spec` are called",
      "then": "no output holds a control character, and both `--json-schema` outputs parse as JSON",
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
      "name": "A carriage return is removed",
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
      "name": "A program written for 0.1.0 is protected as it is",
      "given": "the README's program, with no change to its source",
      "when": "it is called with a name that holds `\\u001b[2K`",
      "then": "stdout shows the greeting with `[2K` and without U+001B",
      "refs": [
        "always-on"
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
      "given": "a command whose output is `{ text }` with `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`",
      "when": "it is called with `--json`",
      "then": "stdout holds the literal text `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe` with each character escaped, holds no raw control character, and parses to the original value",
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
      "id": "ac-document-text",
      "name": "A document on stdout is cleaned",
      "given": "a command that answers a document holding `a\\u009bb`, once as a string and once as UTF-8 bytes",
      "when": "it is called without `--json`, with no `--out` and then with `--out -`",
      "then": "stdout holds the document with `ab` in its place, and no newline is added",
      "refs": [
        "document-text"
      ]
    },
    {
      "id": "ac-document-json",
      "name": "A document under --json is exact",
      "given": "the same command",
      "when": "it is called with `--json` and no `--out`",
      "then": "stdout equals the document as the command gave it, U+009B included",
      "refs": [
        "document-json"
      ]
    },
    {
      "id": "ac-document-file",
      "name": "A document in a file is exact",
      "given": "the same command",
      "when": "it is called with `--out doc.txt`, without and with `--json`",
      "then": "the file holds the document's bytes as given, U+009B included, and the record's digest is the digest of those bytes",
      "refs": [
        "document-file"
      ]
    },
    {
      "id": "ac-no-colour",
      "name": "The colour field is gone",
      "given": "a command whose render reads `terminal.color`, and one whose render reads `terminal.columns`",
      "when": "both are type-checked",
      "then": "the first is a type error and the second is not",
      "refs": [
        "no-colour"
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
      "given": "a runner that leaves control characters in text, one that leaves them raw in runner-encoded JSON, and one that puts a visible mark in place of a removed character",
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
    }
  ],
  "arbitratedQuestions": [],
  "planningNote": {
    "settled": [
      "The runner does it for every program, and a program has nothing to call or turn on for what the runner writes.",
      "The set of characters is phax's, with newline and tab kept.",
      "A character is removed, not replaced by a visible mark.",
      "New conformance cases hold every runner to it."
    ],
    "open": [
      "The exact list of bidirectional controls. phax's file `src/domain/text/controlCharacters.ts` at commit 6f20509 decides it, and it was not read for this spec. The plan copies the list from there and names each code point in the tests.",
      "The ids of the new conformance cases and how they are split.",
      "The name, signature and exact text of the crash function. phax's `writeDefect` at the same commit is the model, because phax's own line must not change.",
      "Whether the README's example and `examples/greet.ts` show the crash function in the main example or in a snippet of its own."
    ],
    "constraints": [
      "The requirements and surface are written on the recommended option of each open question. A different decision on q-colour, q-json, q-document-stdout, q-document-file or q-crash revises the matching requirement, surface element and criteria.",
      "The cleaning covers every write by construction, so that a write added later cannot skip it.",
      "The conformance suite stays free of Node and of a test runner, and `process` is read in `src/adapters/process-io.ts` only.",
      "No released conformance case is edited, except the `color` field of the literal in `program.root-help` if q-colour is decided as recommended.",
      "Comments of the contract that the change makes false are rewritten, such as the one on `Document` that says its bytes are written as they are in both modes.",
      "The change to the contract is stated for the release notes of the next minor version: `color` gone, carriage returns removed from text, and the new `--json` bytes. The version, the tag and the publication stay the maintainer's.",
      "The roadmap item `control-characters` is ticked in the same change, and `docs/briefs/adopt-in-phax.md` names the `--json` difference if q-json is decided as recommended.",
      "`pnpm check:full` passes with no baseline entry added."
    ]
  },
  "docsPage": {
    "kind": "page",
    "page": "README.md, a new section \"Text from elsewhere\" after \"A command's texts\"",
    "reader": "A program author whose commands show text they did not write, and who wants to know what the runner does with it and how to get the exact value.",
    "example": "A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. Newlines and tabs are kept, and colour sequences are removed with the rest.\n\nIf `tool show` answers `a\\u001b[2Kb`, the terminal shows `a[2Kb`. With `--json` the characters are escaped instead, so a parser still reads the original value. A document that you write with `--out` keeps its exact bytes."
  }
}

## The amendment

The maintainer has answered the five open questions in chat (2026-12-29). Revise the whole spec so that its body states
these answers: context, goal, terminology, requirements, surface, non-goals, criteria, planning note and docs page.
Keep the five questions in the open questions, with their ids, because the answers are recorded with
`phax artifact decide` afterwards. In each, make the recommendation the option chosen below, with its rationale.

The rule behind every answer: the runner sanitizes completely by default. Anything more is an explicit exception that
the program's own author writes, and an exception never applies to text that came from elsewhere. Colours are the first
and only exception. State this rule in the product goal.

1. q-colour: `named-styles`. The package offers colours in this change.
   - A command says which piece of its text has which style, from a short closed list: a few colours, bold and dim. The
     runner writes the escape sequences. Nothing in the list moves the cursor or erases anything.
   - Using a style is the opt-in. There is no other switch, and a command that uses none writes plain text as today.
   - A styled piece is told apart from an ordinary string by its kind, not by looking for sequences in a string. A
     control character inside a value is removed even when the value is itself styled or put in a styled text, so a
     value can neither add a colour nor end one.
   - A style ends with its piece and does not leak into what follows.
   - The texts that a command hands the runner to show may be styled: `render`, `notes`, `progress`, `say` and the
     sentence of a declared error, including its form with `out` and `err`. A plain string stays accepted in each, so a
     command written for 0.1.0 that does not read `terminal.color` still type-checks. Help, manual entries, topics and
     the runner's own refusals carry no styles: a non-goal of this change.
   - The runner writes styles on a stream only when that stream is a terminal, NO_COLOR is unset as `processIo` reads
     it today, and the call has no `--json`. stdout and stderr are decided separately. Today `color` is read from stdout
     alone, so `tool 2> log` run in a terminal would put sequences in the log. When styles are not written, the same
     text is written without them, and the text in JSON lines never holds one.
   - `Terminal.color` leaves what a renderer is handed, because a program no longer has anything to decide with it.
     Checked on 2026-12-29: neither holdline nor phax reads the field in a command or writes a colour.
   - Show the surface as a real program would write it and as it prints: with colours, piped, with NO_COLOR, with
     `--json`, and with a foreign value that holds a colour sequence. Suggested shape, names indicative:
     render: (finding) => styled`${red("blocking")}: ${finding.message}`
   - Show the change to `Io` too, if it changes: a runner has to learn for each stream whether it is a terminal and
     whether it takes colours. A program may hand the runner an Io whose `out` is its `err`, as holdline does to write
     its help on stderr, and that must keep working.
2. q-json: `escape`, and in ALL the JSON the runner writes, not only with `--json`: the answer of a command without
   `render`, the record of `--out`, and the contracts of `--json-schema` too. The character is written in its escaped
   form there, so the value stays exact with or without `--json`. This replaces the non-goal that says the exact value is
   lost in JSON printed without `--json`, and the part of the terminology that calls that JSON text. `encodedText` and
   `messages` are exported by the package: say what a program that calls them gets.
3. q-document-stdout: a new option, `screen`, which the draft does not have. A document on stdout is cleaned when stdout
   is a terminal, with or without `--json`, and is exact otherwise (redirected to a file, or piped), with or without
   `--json`. `--out -` is stdout. What it abandons: the protection when another program prints the piped document as it
   is, such as `tool export | cat`. Why: `ls` does the same with file names (tested on macOS on 2026-12-29: `?` on a
   terminal, the exact bytes in a pipe), the danger is on a screen, and `tool export > file` must keep the document's
   bytes, carriage returns included. This rule is for documents only: ordinary text is cleaned wherever it goes. It
   differs from phax's copy, which also cleans a redirected document, so `adopt-in-phax` lists it.
4. q-document-file: `exact`.
5. q-crash: `offer`. holdline prints that line itself today without cleaning it, and phax has its own function. The
   README's example shows the call.

Facts the draft lacked:
- The exact set at phax's commit 6f20509, by code unit: U+0000 to U+001F except U+0009 and U+000A; U+007F to U+009F;
  U+061C, U+200E, U+200F; U+202A to U+202E; U+2066 to U+2069. Put it in the terminology and drop it from what is left open.
- Two released conformance cases hold a literal with `color`, not one: near lines 3114 and 4779 of
  `src/internal/conformance/cases.ts`. Read both, and say what changes in them.

Keep it as short as it can be while each behaviour stays testable.

