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

---

# Headless authoring — output contract

You are authoring the spec `control-characters` in a headless session spawned by `phax artifact new spec --headless`.

- Return ONLY a JSON object valid against the spec document JSON Schema below.
- No code fences, no Markdown, no commentary before or after the JSON.
- Write no files: phax renders the Markdown artifact from your JSON, writes it and commits it.
- The JSON object is your final message.
- `other` is a reserved id, implicit on every question: never list an option with the id `other`, and never recommend it.
- Set `arbitratedQuestions` to `[]`: an authoring session leaves every question open, in `openQuestions`.

## spec document JSON Schema

{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "phax spec document",
  "type": "object",
  "properties": {
    "$schema": {
      "type": "string",
      "enum": [
        "https://docs.phax.run/schemas/spec-document/0.32.0.json"
      ],
      "description": "The spec-document format's shape, exactly: https://docs.phax.run/schemas/spec-document/0.32.0.json",
      "const": "https://docs.phax.run/schemas/spec-document/0.32.0.json"
    },
    "kind": {
      "type": "string",
      "enum": [
        "spec"
      ]
    },
    "title": {
      "$ref": "#/$defs/NonEmptyString"
    },
    "ground": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "path": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "note": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "required": [
          "path",
          "note"
        ],
        "additionalProperties": false
      }
    },
    "context": {
      "$ref": "#/$defs/NonEmptyString"
    },
    "problem": {
      "$ref": "#/$defs/NonEmptyString"
    },
    "productGoal": {
      "type": "object",
      "properties": {
        "statement": {
          "$ref": "#/$defs/NonEmptyString"
        },
        "guidingRule": {
          "$ref": "#/$defs/NonEmptyString"
        }
      },
      "required": [
        "statement",
        "guidingRule"
      ],
      "additionalProperties": false
    },
    "terminology": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "term": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "definition": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "required": [
          "term",
          "definition"
        ],
        "additionalProperties": false
      }
    },
    "requirements": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "title": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "pattern": {
            "type": "string",
            "enum": [
              "ubiquitous",
              "event",
              "state",
              "unwanted",
              "optional"
            ]
          },
          "statement": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "required": [
          "id",
          "title",
          "pattern",
          "statement"
        ],
        "additionalProperties": false
      }
    },
    "surface": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "surface": {
            "type": "string",
            "pattern": "^(cli|config|file|api|package|internal): "
          },
          "summary": {
            "type": "string",
            "pattern": "^[^\\n\\r\\u0085\\u2028\\u2029]+$",
            "description": "One sentence, in the consumer's words: what whoever consumes this element can now do or sees differently. Never where it lives or how it is built."
          },
          "binding": {
            "type": "string",
            "enum": [
              "normative",
              "indicative"
            ]
          },
          "before": {
            "anyOf": [
              {
                "type": "string"
              },
              {
                "type": "null"
              }
            ]
          },
          "after": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "required": [
          "surface",
          "summary",
          "binding",
          "before",
          "after"
        ],
        "additionalProperties": false
      }
    },
    "nonGoals": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/NonEmptyString"
      }
    },
    "acceptanceCriteria": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "name": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "given": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "when": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "then": {
            "$ref": "#/$defs/NonEmptyString"
          },
          "refs": {
            "type": "array",
            "minItems": 1,
            "items": {
              "$ref": "#/$defs/NonEmptyString"
            }
          }
        },
        "required": [
          "id",
          "name",
          "given",
          "when",
          "then",
          "refs"
        ],
        "additionalProperties": false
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
                  "revised"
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
                    "revised"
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
    },
    "planningNote": {
      "type": "object",
      "properties": {
        "settled": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "open": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/NonEmptyString"
          }
        },
        "constraints": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/NonEmptyString"
          }
        }
      },
      "required": [
        "settled",
        "open",
        "constraints"
      ],
      "additionalProperties": false
    },
    "docsPage": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "enum": [
                "page"
              ]
            },
            "page": {
              "$ref": "#/$defs/NonEmptyString"
            },
            "reader": {
              "$ref": "#/$defs/NonEmptyString"
            },
            "example": {
              "$ref": "#/$defs/NonEmptyString"
            }
          },
          "required": [
            "kind",
            "page",
            "reader",
            "example"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "enum": [
                "none"
              ]
            },
            "why": {
              "$ref": "#/$defs/NonEmptyString"
            }
          },
          "required": [
            "kind",
            "why"
          ],
          "additionalProperties": false
        }
      ]
    }
  },
  "required": [
    "$schema",
    "kind",
    "title",
    "ground",
    "context",
    "problem",
    "productGoal",
    "terminology",
    "requirements",
    "surface",
    "nonGoals",
    "acceptanceCriteria",
    "openQuestions",
    "arbitratedQuestions",
    "planningNote",
    "docsPage"
  ],
  "additionalProperties": false,
  "description": "Checked by phax's parser, not by this JSON Schema: requirement ids are unique; every acceptance criterion `refs` entry names an existing requirement; every requirement is referenced by at least one acceptance criterion; question ids are unique across openQuestions and arbitratedQuestions, and each question's option ids are unique; no option has the id `other` and no `recommendation` is `other`, because `other` is reserved and implicit on every question; each question's `recommendation` names one of its options; and each arbitrated question's verdict, and every verdict in its history, has `chosen` name one of its options or the reserved `other`, and `abandoned` hold exactly the other listed options, each once (every listed option when `chosen` is `other`); and an authoring session's answer leaves every question open, so its arbitratedQuestions is [].",
  "$defs": {
    "NonEmptyString": {
      "type": "string",
      "pattern": "^[\\s\\S]+$"
    }
  }
}

## Brief

`control-characters`: the runner removes the characters that a terminal acts on from everything it writes as text, so
that a value a program shows cannot drive the terminal of the person who reads it.

## Why

A command often shows text that its author did not write, such as the message of a commit, the name of a file or the
answer of an AI agent. That text can hold escape sequences. When a program prints them as they are, the terminal obeys
them: they can erase a line that was already written, recolour a warning so that nobody sees it, or write to the
clipboard on the terminals that allow it. Bidirectional controls do not move the cursor, but they can show a command in
another order than the one it runs in.

phax found this in its own security review and fixed it on 2026-12-24, in the copy of the library that it still keeps.
The package was taken out of phax on 2026-12-11, so it does not have the fix. A program that uses 0.1.0 is not
protected, and phax would lose its protection if it moved to the package as it is.

## What exists (read it; do not restate it)

- **What 0.1.0 does**, checked on 2026-12-28 on the version published to npm. A command answers the text
  `a\u001b[2Kb\u009bc‮d\u007fe`, and another one fails with it. Without `--json`, all four control characters
  reach stdout and stderr unchanged. With `--json`, JSON's own escaping covers `\u001b` only, and the other three are
  written as they are.
- **phax's fix:** commit
  [`6f20509`](https://github.com/lbdremy/phax/commit/6f20509510f7acd6f3b82d29233a721d92b70eef). The set of characters
  and the function are in
  [`src/domain/text/controlCharacters.ts`](https://github.com/lbdremy/phax/blob/6f20509510f7acd6f3b82d29233a721d92b70eef/src/domain/text/controlCharacters.ts):
  the C0 controls except newline and tab, DEL, the C1 controls and the bidirectional controls. `strippedIo` in the
  runner applies it to every write without `--json`, and `writeDefect` to the line that a crash leaves on stderr. Its
  tests are in `tests/unit/text/controlCharacters.test.ts`.
- **Where the package writes:** `out` and `err` of the `Io` that
  [`src/internal/runner/run.ts`](../../src/internal/runner/run.ts) is given. Help, refusals, notes, notices and answers
  all go through them.
- **What a renderer is told of the terminal:** `Terminal` in
  [`src/contracts/command.ts`](../../src/contracts/command.ts) has a `color` field, so a program may expect to write
  colours itself. Colours are escape sequences too, and phax's fix removes them. phax writes none.

## Settled (do not reopen)

1. **The runner does it, for every program.** A program has nothing to call and nothing to turn on, because a protection
   that each command must remember is one that a command will forget.
2. **The same set of characters as phax**, newline and tab kept, so that phax's text does not change when it takes the
   package.
3. **A character is removed, not replaced** by a visible mark, as phax does.
4. **A new conformance case holds every runner to it.** A runner written another way, or in another language, must give
   the same text.

## Open questions

- **A program that writes its own colours.** Removing every escape sequence makes `Terminal.color` useless. Either the
  package drops that field and a program has no colours, or a renderer says which parts are its own styling and the
  runner cleans only the rest. The first is simpler and leaves no way around the protection, but it takes away something
  that 0.1.0 offers. Letting colour sequences through is not an answer, because a value could then hide or fake a line
  with them.
- **`--json`.** phax leaves it unchanged, so DEL, the C1 controls and the bidirectional controls stay raw in the
  answer. Writing them as `\u` escapes would protect a person who reads the JSON in a terminal, and a parser would read
  the same value. It would change the bytes of phax's answers, which `adopt-in-phax` must then list.
- **A document written with `--out`:** whether it stays as the command gave it. It is a file and not a terminal, so the
  proposal is to leave it alone.
- **A crash outside the runner.** phax has `writeDefect` for an error that reaches its `main`. Say whether the package
  offers the same function, or whether each program writes that line itself.

## Order

Before `adopt-in-phax`, which would otherwise lose the protection. holdline has run on 0.1.0 since 2026-12-29, so it is
not protected until it takes the version that holds this change.

## Out of scope

- Asking a program to check its values before it shows them.
- The bytes a command writes to files of its own.
