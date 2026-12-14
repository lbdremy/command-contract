---
name: phax-planning
description: Write or review a plan.md that `phax run` extracts and `phax plans lint` checks — phase structure, required fields, model/effort, commit metadata.
---

# phax planning skill

Use this skill when you are asked to write or review a `plan.md` that
`phax run` will extract and `phax plans lint` will check.

## What phax expects

`phax run` performs the extraction, turning your `plan.md` into `phax-plan.json`
in two stages:

1. **Deterministic first.** phax parses the Markdown structure directly (an
   mdast tree) and pulls out every required field. This is instant, free, and
   reproducible — no model call. It succeeds only when the plan follows the
   exact structure this skill describes: the `## phase-NN — <Title> {#anchor}`
   headings, the `**Recommended model:**` / `**Recommended effort:**` lines, the
   three planned-file sections, and the commit subsections. Authoring plans to
   this shape is what keeps extraction on the fast path.
2. **LLM fallback.** If the deterministic parse fails for any reason (a missing
   section, a malformed heading, prose where a list was expected), phax falls
   back to passing your `plan.md` to Claude Code with the `phax-plan.json` JSON
   Schema and asking it to return only structured JSON. A warning records why
   the deterministic path was skipped, so a plan that silently drops off the
   fast path is visible.

Either way, extraction succeeds only when every required field is present and
unambiguous, and it fails loudly when required data is missing — it never
guesses.

Each phase also declares the files it expects to touch. After a phase commits,
phax reconciles those declarations against the actual git diff and asks the
executing agent to explain any deviation in its handoff (see
[End-of-phase file reconciliation](#end-of-phase-file-reconciliation)).

## Lint before you run

`phax plans lint <plan>` reports every mechanical defect of a plan before a run
touches it — read-only, and model-free, so it never falls back to the extraction
model. Nine checks: **structure** (every field the deterministic parse requires,
reported in full rather than stopping at the first, plus an error for a phase
number missing from phase-01 … phase-NN, such as phase-02 in a plan with phase-01
and phase-03), **files** (the planned
create/edit lists walked in phase order against the working tree — an edit of a
file no earlier phase creates, or a create of a file that already exists, is an
error), **gate-profile** (a declared gate profile that `phax.json` does not define is an
error naming every defined profile; a missing or doubled declaration is a **structure**
error), **commands** (the plan's required commands against `security.agentCommands` and the
declared profile's steps; skipped when that profile is undefined), **models** (each phase's model/effort against the routing
catalog, each declared assignment bound against the catalog, each phase against the bound that governs it or the policy default, and a line still using the old reason label, which is now `**Assignment reason:**`), **interactive**
and **acceptance** (a malformed `**Mode:**` or acceptance line; the interactive-phase rules below: placement, and no planned file to create or edit; and the acceptance-phase rules below, including an acceptance phase with no `acceptance` provider configured and an interactive phase in an acceptance role; one inside a pair is allowed), **tests** (a test line off the format, an acceptance-loop line on a phase that is not an acceptance phase, an acceptance phase with no acceptance-loop line and a criterion id the source spec does not have are errors; a criterion no phase covers, and a source spec with no readable criterion ids, are warnings; a phase with no line is not flagged), and **advisory** (when `phax.json` registers a `planAuditor`, every
finding it returns about the plan's shape — one warning per phase it names). It
exits 1 when any finding is an error; advisory findings are always warnings, so
they never fail the lint — treat them as planning advice. With no auditor
registered, or on a plan the deterministic parser cannot read, there are no
advisory findings. A `Draft` plan lints like any other — run it while drafting,
not only before approval. The run preflight (`phax run`, `phax resume`) also
refuses, with exit 11, a phase whose section it cannot locate in plan.md; a phase
is located by its `## phase-NN` id heading or by its `{#anchor}`. It refuses the same
`models`, `interactive` and `acceptance` errors with exit 11: a departure from a bound
without a reason, an invalid bound, or a part bound the architecture provider does not
resolve (provider missing or failing, or the part gone) stops `phax run` before the run is
named and `phax resume` before its next phase starts ("Assignment preflight failed"), and
`phax plans lint` shows the same findings first. Extraction refuses a plan with a departing test line
before any model call, naming the line and `phax plans lint`. To see a plan's shape before you approve
or run it, `phax plans overview <plan>` lays it out phase by phase, with its planned files in the
architecture's parts and its criterion coverage.

## Run title and short name

The plan's single top-level `# ` heading is the run title. The extraction
derives both extracted run-level fields from it:

- `run.title` — the heading text verbatim.
- `run.shortName` — the same text slugified (lowercase, hyphen-separated). The
  short name is the run's identity: it names the run folder and the Git branch
  (`phax/<shortName>`).

Write exactly one `# ` heading per plan and keep it short and descriptive — a
long title becomes a long branch slug. Do not add a separate name or namespace
field; the top-level heading is the sole source of the run's identity.

## Plan frontmatter block

Create a repo-tracked plan with
`phax artifact new plan <slug> --spec <spec path> --last|--not-last`
(omit all three when there is no source spec; both flags are refused without `--spec`): it names the file
`docs/plans/<YYMMDDHHMM>-<slug>-plan.md` from the clock — the slug must equal the
source spec's slug, which `phax plans lint` checks — and writes the frontmatter
block; you fill in the body. Never compute the stamp yourself, and refer to a plan
by its slug in prose, commits and pull requests, never by its stamp.

Every plan carries a YAML frontmatter block at offset 0, before the `# ` title:

```markdown
---
status: Approved
source-spec: docs/specs/<YYMMDDHHMM>-<slug>.md
completes-spec: false
---
```

- **`status`** — the plan's lifecycle status, one of `Draft`, `Approved`,
  `Stale`, `Abandoned`, `Completed`. phax **enforces the run gate: only an
  `Approved` plan can run** — `phax run` refuses any other status (naming the
  remedy) before extraction. Approve a repo-tracked plan with
  `phax artifact approve docs/plans/<YYMMDDHHMM>-<slug>-plan.md`; for a loose `plan.md`, set
  the key by hand. `approve` takes `--by operator` or `--by machine:<grant>`, required
  without a terminal. `phax artifact reopen` moves an `Approved` or `Stale` plan back to
  `Draft`. Extraction is never gated, so a `Draft` still extracts for preview.
- **`source-spec`** — the spec this plan implements
  (`docs/specs/<YYMMDDHHMM>-<slug>.md`), or `null` when there is no source spec. It is the
  lineage anchor for staleness tracking.
- **`completes-spec`** — `true` when this plan is its spec's last and its run completes
  the spec, `false` when more plans of the spec follow. Required when `source-spec` names
  a spec; absent (refused) when it is `null`. Every plan of a spec except the last says
  `false`. The chain gate still applies on top of `true`. The value is fingerprinted, so
  changing it on an Approved plan makes the plan stale. `--last` writes `true`,
  `--not-last` writes `false`.
- **`approved`** — optional; a mapping with `date` and `baseline` written by
  `phax artifact approve` when it stamps the approval. Absent on a plan that has
  never been approved; `reopen` clears it.

This block is frontmatter, not preamble prose. It is **not** extracted into
`phax-plan.json` — it governs the run gate and lineage, not phase structure — but
the extractor skips the block before parsing the plan body, so keep it present
and accurate on every plan.

## Per-phase field set

Each phase section must contain all of the following. Fields marked **extracted**
are pulled by the extraction into `phax-plan.json`; the rest are
informational for the executing agent.

| Field                    | Location in section                                     | Extracted? |
| ------------------------ | ------------------------------------------------------- | ---------- |
| `id`                     | Derived from the heading (`phase-01` → `"phase-01"`)    | yes        |
| `title`                  | Section heading after the dash                          | yes        |
| `model`                  | `**Recommended model:** <model-id>` line                | yes        |
| `effort`                 | `**Recommended effort:** low\|medium\|high` line        | yes        |
| Assignment reason        | `**Assignment reason:** <reason>` line under the effort line, only on a phase that departs from its governing bound or the default | no         |
| `mode`                   | `**Mode:** interactive` line in the header paragraph, after the model, effort and Assignment reason lines; absent means `headless` | yes        |
| `acceptance`             | `**Acceptance phase:**` and `**Acceptance test files:**` lines in the header paragraph, after the model, effort and Assignment reason lines; absent means `null` | yes        |
| `planMarkdownAnchor`     | `{#phase-NN-<slug>}` in the heading line                | yes        |
| `plannedFilesToCreate`   | `### Planned files to create` list                      | yes        |
| `plannedFilesToEdit`     | `### Planned files to edit` list                        | yes        |
| `optionalFilesToEdit`    | `### Optional files that may be edited` list            | yes        |
| `commit.subject`         | `### Commit subject` subsection                         | yes        |
| `commit.body`            | `### Commit body` subsection                            | yes        |
| Objective                | Opening paragraph of the phase section                  | no         |
| Detailed instructions    | `### Detailed instructions` bullet list                 | no         |
| Boundary contracts       | `### Boundary contracts` subsection                     | no         |
| Test strategy            | `### Test strategy` subsection (`testLines`)            | no         |
| Implementation order     | `### Implementation order` subsection                   | no         |
| Excluded scope           | `### Excluded scope` list                               | no         |
| Verification             | `### Verification` (what proves the phase beyond the declared gate profile; never the profile's name) | no         |
| Expected handoff content | `### Expected handoff content`                          | no         |

The run-level field `requiredCommands` (extracted from `## Required commands` in
the plan preamble) is **not** per-phase — it applies to the whole run. See
[Required commands declaration](#required-commands-declaration).

`mode` and `acceptance` are read by phax from the header lines, never by the extraction model.
An acceptance phase runs when an `acceptance` provider is configured (see
[Acceptance phases](#acceptance-phases)). An interactive phase stops the run for a person's review
(see [Interactive phases](#interactive-phases)); a plan writes a `**Mode:** interactive`
line only on such a phase, and no `**Mode:**` line on any other.

The three planned-file arrays are **required**: the section must be present even
when it is empty (write `- (none)` for an empty list). The extraction pulls
all three into `phax-plan.json`, where they back the end-of-phase file
reconciliation.

## Phase section structure

```markdown
## phase-NN — <Title> {#phase-NN-<slug>}

**Recommended model:** <model-id>
**Recommended effort:** low | medium | high
**Assignment reason:** <why this phase leaves its governing bound or the default — omit the line when it conforms>

<Objective — one short paragraph: the user- or system-visible capability this
phase adds.>

### Detailed instructions

- <what to implement, in enough detail for the chosen model/effort to succeed>

### Planned files to create

- <repo-relative path you expect to NOT exist before the phase>

### Planned files to edit

- <repo-relative path you expect to modify>

### Optional files that may be edited

- <repo-relative path that may need a touch depending on implementation>

### Boundary contracts

<consumer/producer contracts this phase crosses; omit if it crosses none>

### Test strategy

- <guarantee> — <size> · <technique> · <oracle> · <acceptance | in-phase>[ · <acceptance criterion id>]

### Implementation order

<recommended order, usually core-to-surface>

### Excluded scope

- <what is explicitly NOT in this phase>

### Verification

<what proves this phase beyond the declared gate profile — never the profile's name>

### Expected handoff content

<what the agent must record in phase-handoff.md, including an explanation for
any file-plan deviation phax flags>

### Commit subject

<single-line conventional-commit subject>

### Commit body

<commit body explaining the change>
```

## Heading format

```
## phase-NN — <Title>  {#phase-NN-<slug>}
```

- `NN` is zero-padded to two digits.
- `<slug>` uses only lowercase letters and hyphens.
- The anchor must be on the same line as the heading.
- The extraction derives `id` as `"phase-NN"` (e.g. `"phase-01"`, matching
  `/^phase-\d{2}$/`) and `planMarkdownAnchor` from this line, and errors without
  the anchor.

## Planned files and end-of-phase reconciliation {#end-of-phase-file-reconciliation}

After a phase commits, phax compares the files it actually changed
(`git diff --name-status HEAD^ HEAD` in the phase worktree) against the phase's
`plannedFilesToCreate`, `plannedFilesToEdit`, and `optionalFilesToEdit`, and
writes a reconciliation report into the phase folder. phax computes this
deterministically — the agent does not author it. Touching a file from the
optional list is never flagged. Anything else that diverges — a planned file left
untouched, or an unplanned file created or edited — is a deviation the executing
agent must explain in `phase-handoff.md`.

Write the file lists to make this signal useful:

- List every file you genuinely expect the phase to create or edit. Accuracy
  beats optimism — an over-long list produces noise; an under-list produces
  false deviations.
- Use the optional list for files that may need a touch depending on
  implementation details (test factories, barrel/`index` files, route tables).
- Tests are files — list them in the create/edit sections too.
- Do not list files you only read. Reconciliation is about writes.
- Write each path in canonical form: repository-relative with `/` separators, no `./`, empty, `.` or `..` segment, no leading or trailing `/` and no backslash (`src/widget.ts`). phax rewrites another spelling it reads from a plan.md, refuses it in a plan document, and refuses everywhere a path that is empty, absolute, leaves the repository, names a directory or contains a backslash.

The planned files to create and edit (not the optional list) also leave phax as
facts. A gate step that declares `"input": "gate-request"` receives every phase's
planned files on stdin, and so does a brief provider. A report step can then
let a finding pass in this phase when a later phase plans to touch its file. A
phase's brief covers that phase's planned files. So, when a later phase is meant to
finish what an earlier one starts, list the shared file in the later phase's
create or edit section, not under optional. Otherwise a report-step gate sees
nothing still to come, and fails the earlier phase.

### Editing skill files

Claude Code protects `.claude/`, so a secure phase can write a `.claude/skills/...` file
only when that exact file is listed in the phase's planned-file sections. Declare every
skill file the phase writes, including new files such as `references/*.md`; undeclared
siblings, glob paths, and other `.claude/` paths stay denied. A plan that declares skill
files must be run with `phax run --allow-skill-edits`, or the preflight refuses it (see
`docs/security.md`).

## Acceptance phases

An acceptance phase writes the tests that a later phase passes; a configured `acceptance`
provider judges both gates.

- **Declare one only when an `acceptance` provider is configured.** The headless authoring
  prompt says so; otherwise check `acceptance` in phax.json and its overlays by hand. Without a
  provider, keep tests and code in one phase: `phax plans lint` reports an `acceptance` error
  and exits 1, and `phax run` and `phax resume` refuse the plan with exit 11.
- **Two header lines** sit after the model, effort and Assignment reason lines of the acceptance
  phase: `**Acceptance phase:** yes` (the next phase passes it) or
  `**Acceptance phase:** passed by phase-NN`, then `**Acceptance test files:** <paths>`.
- **The acceptance test files are a subset of the acceptance phase's planned files** to create or edit.
  The phase may plan stubs that are not acceptance test files.
- **The acceptance phase marks its tests.** Every test it adds or modifies carries the test
  runner's expected-failure marker, so the test command stays green; it may delete tests.
- **The passing phase** (the next phase, or the one named) removes the markers and writes
  the code. Removing the markers is its only change to the acceptance test files.
- **No phase in between** plans an acceptance test file, an interactive phase may sit in between and
  never takes an acceptance role, and one phase passes one acceptance phase.

### What makes a good acceptance test

An acceptance pair is the acceptance loop, not test-driven development: every acceptance test is written
before the code, in another phase, and frozen once committed. The passing phase cannot
adjust one it disagrees with; the run pauses instead. So hold each acceptance test to these rules:

- **It tests the surface the spec shows, through a stable entry**: a use case, a port, a
  decoder, a command, a state transition. Never the code's internal design (helpers, private
  modules, call order): the code does not exist yet, and a frozen test of its internals pauses
  the run on a disagreement that is not one.
- **It traces to an acceptance criterion** of the source spec. Name the criterion id on its
  Test strategy line; a criterion with no acceptance test and no in-phase test is a gap in the plan.
- **What it judges with is frozen with it.** Property generators, model or transition
  tables, fixtures and expected files the acceptance test reads go on the `**Acceptance test files:**` line
  too; otherwise the passing phase can narrow a generator or edit a table until the
  acceptance test passes. A generator derived from a type or schema the passing phase may change
  is not frozen: freeze the schema in an earlier phase, or write the generator by hand.
- **It fails for the reason it states.** Against the acceptance phase's stubs, each acceptance test must
  fail on its assertion, not because a module, export or type is missing. Plan the stubs the
  tests compile and load against, and make them fail recognizably (a stub that throws a
  not-implemented error). An acceptance test red for the wrong reason passes its marker, then cannot
  be repaired by the passing phase.
- **It is deterministic.** A randomized acceptance test (property, fuzz) runs on a fixed seed in the
  gate, so a fix loop never chases a counterexample that moved.
- **Not every test is an acceptance test.** The unit tests that drive the code's design are the
  inner loop: the passing phase and ordinary phases write them freely, test-first where
  the logic warrants it, and the gate judges them like any test.

## Interactive phases

An interactive phase stops the run after the phase so a person can review the work and
correct the pattern before later phases repeat it. `phax run` sets the phase up, runs one
read-only first turn, then stops in `awaiting_review` (exit 13); `phax resume` closes the stop
with the gate and a commit of the person's correction.

- **Declare one directly after the first phase that sets a pattern at least one later phase
  repeats**, and never by default. A plan with nothing to review writes no `**Mode:**` line:
  the operator can hold any other phase at run time with `phax run --hold`, so a plan does
  not declare a stop for a review the operator may or may not want.
- **One header line**, `**Mode:** interactive`, sits after the model, effort and Assignment
  reason lines of the phase.
- **It plans no file to create or edit.** Its optional files name what the person may touch;
  its Detailed instructions name what to review, the pattern at stake and the later phases
  that repeat it. Lint reports a planned file to create or edit as an error.
- **Placement.** It is never the first phase (no earlier phase has set a pattern), never the
  last (the final phase is already kept open for review), and never directly follows another
  interactive phase.
- **Bounds.** It is held to the assignment bounds through its optional files, like any phase.
- **Acceptance tests.** It may sit inside an acceptance pair, where a person reviews the acceptance tests before
  they are passed and phax judges them again, and it never takes an acceptance role.

## Boundary contracts (informational)

When a phase crosses a boundary of the repository's architecture (in the example
architecture: page/cli/surface → view-model, view-model → application command,
command → port, …), describe the contract in
consumer/producer terms: who needs something, who provides it, and the stable
shape between them. Be strict on the semantic need, adaptable on the exact
interface shape. These are not extracted (human-readable only). Omit the section for a phase that crosses no boundary.

## Test strategy

A phase's `### Test strategy` is data. phax reads each line into a test line (`testLines` in
`phax-plan.json`), `phax plans lint` checks the lines, and `phax plans overview <plan>` shows them
phase by phase with the coverage of the source spec's criteria. One line per guarantee the phase
adds or changes, each placed on four coordinates.

```markdown
- <guarantee> — <size> · <technique> · <oracle> · <acceptance | in-phase>[ · <acceptance criterion id>]
```

For example:

```markdown
- every (state, transition) pair is accepted or refused as the table says — small · table · transition table · acceptance · AC-3
- a gate-report decodes or is refused with a typed error, never a crash — small · fuzz · the decoder's refusal · in-phase
- the git adapter's fake and the real adapter agree on branch creation — medium · contract · shared suite · in-phase
```

**The coordinates.**

- **Size — what the test touches.** `small`: one process and memory only. `medium`: one
  machine (disk, subprocesses, a local repository, localhost). `large`: anything beyond (the
  network, a real provider or service). Size, not "unit" or "integration", decides speed
  and flakiness: pick the smallest size that still exercises the guarantee.
- **Technique — how inputs are chosen.** `example` (hand-picked cases), `boundary` (equivalence partitions and boundary values: the empty case, each limit, just outside it; not the code review's `boundary` lens), `table` (every case
  of a finite domain, such as every state × transition), `property` (generated inputs
  against an invariant: round-trip, idempotence, an invariant that must always hold),
  `metamorphic` (two runs whose outputs must relate: the same result with an irrelevant
  section added, reordered, or reformatted), `stateful` (generated command sequences against
  a model), `fuzz` (arbitrary or malformed input at a boundary), `contract` (one suite run
  against both a fake and the real adapter), `smoke` (the real entry, end to end).
- **Oracle — what judges the result.** An expected value, an invariant, a reference table or
  model, a relation between two runs, a typed refusal. Name it: a test whose oracle you
  cannot name guarantees nothing.
- **Where — which loop owns the test.** `acceptance`: written in an acceptance phase and frozen until
  its passing phase (the acceptance loop, see [Acceptance phases](#acceptance-phases)). `in-phase`:
  written with the code in the same phase, free to change while the phase runs (the inner,
  test-driven loop). An acceptance phase lists its acceptance lines; its passing phase lists only
  its own in-phase lines. Without an `acceptance` provider every line is `in-phase`.
  `acceptance` names a test's purpose, checking a specified acceptance criterion, not its
  size: an acceptance test may be `small`.

**Defaults by kind of code.** Read the kind from the repository's architecture, then start
from its default and depart only for a reason:

| Kind of code                                        | Size         | Technique                                         | Acceptance candidate                    |
| --------------------------------------------------- | ------------ | ------------------------------------------------- | --------------------------------------- |
| Pure decision logic (rules, routing, computation)   | small        | example, then property or metamorphic             | yes, when the spec states its I/O       |
| State machine or lifecycle                          | small        | table over every (state, transition), stateful    | yes: the table is the spec              |
| Decoder, parser or codec at an external boundary    | small        | property (round-trip), fuzz (never a crash)       | the round-trip, yes; the fuzz in-phase  |
| Use case orchestrating ports                        | small        | example against fake ports                        | yes, at the use case's entry            |
| Adapter to an external tool or service              | medium       | example against the real thing, contract          | no: its behaviour is the tool's         |
| Composition root, CLI entry, route                  | medium/large | smoke                                             | yes, for the surface the spec shows     |
| Architecture rule (layering, dependency direction)  | small        | fitness check the project already runs            | no                                      |

**The grammar's settled points.**

- Separators are exactly ` — ` (U+2014) and ` · ` (U+00B7), each with one space either side; `--`, `-`
  or doubled spaces are errors.
- An oracle may hold ` · ` but never ` — `, and never starts with `— ` or ends with ` ·`. A guarantee
  may hold both.
- The criterion is an id from the source spec's sidecar (a headless session is given the list), and
  the last field when present.
- A phase that tests nothing writes `- (none)`, or omits the section.
- A wrapped line (no blank line between) continues its entry; any other text in the section, such as a
  sentence introducing the list, is an error.

**Rules.**

- **A fake earns its place by a contract suite.** A fake port used by small tests is only as
  true as its agreement with the real adapter; when a phase adds or changes a fake, it adds
  or extends the suite both run.
- **Randomized tests run on a fixed seed in the gate**, and a counterexample a property
  finds becomes an example test that stays.
- **Every acceptance criterion the phase serves appears on at least one line**, in the
  `acceptance` or the `in-phase` loop.
- **A new technique is a planned dependency.** A technique the project has no library for
  (a property-based testing library, a mutation tool) is not planned silently: adding the
  dependency is a phase of its own, or an arbitration.

## Planning doctrine

- **Plan outside-in.** Start from the need the consumer sees and trace the path
  it takes through the repository's parts. This is how you discover which files
  each phase touches.
- **Implement inside-out.** Order the work from the parts others depend on to
  the surface, so the surface never claims a behavior the core does not yet
  provide.
- **Verify outside-in.** End by checking the consumer-visible behavior end to
  end, then let the gates confirm it. With an `acceptance` provider, the acceptance
  side of that check is written first, as acceptance tests, and the code is implemented
  inside-out against them.

### The repository's architecture

Read the repository's architecture before cutting phases. Run `phax architecture`,
or `phax architecture <path>...` for the parts the plan touches: with an
architecture provider configured, it prints the repository's architecture, then the
owner's assignment bounds when `phax.json` declares any. Without a provider, it
exits 1 with one line saying so, followed by the bounds when declared. That exit
means: read the architecture from the code and its documentation (README, CLAUDE.md
or equivalent) instead, and carry on. It is not a failure of the repository.

Either way, plan against it: its parts, the direction of their dependencies, and
the boundaries its own checks enforce.

### One example architecture

A layered application: page → view-model → command → domain → port → adapter →
storage, implemented domain → ports → command → adapter → view-model → view →
route. Use it only where the repository is built this way.

## Technical arbitrations

Planning is where technical trade-offs get decided — contract shapes, phase
decomposition, which part owns a behavior. A phase's model and effort are not
an arbitration: see "Choosing a model and effort". The spec
deliberately leaves these open ("what, not how"); do not resolve them silently.

- **Surface real arbitrations as questions.** When two viable approaches differ
  in what they sacrifice, stop and ask the human **before writing the phases** —
  the same clarify gate the spec applies in its §9, applied at the plan layer.
  Bundle the questions in one pass; don't drip them one at a time. An arbitration
  is real when both options would pass the gates; a choice with only one viable
  option is not a question, just make it.
- **Never accept a security loss silently.** When an option's loss weakens a security
  boundary, the arbitration is always a question for the human, even when only one option
  seems viable and even when you would recommend it. It never appears as a "loss accepted" in
  `## Technical arbitrations`. A security loss is anything that lets an agent, or a process it
  starts, do more than it could before:
  - a command granted to a session;
  - a wider write scope, sandbox or network path;
  - a process that runs outside the sandbox;
  - a file an agent can edit that decides what another command runs, such as a config key
    naming a command;
  - a credential or token within reach.

  In the option's `abandons`, say what an agent could do with the loss, not only which
  mechanism changes. For example: "the session can edit `phax.local.json` and then run any
  command through the granted one", not "the granted command is not sandboxed". Headless, put
  the question in `openQuestions`: approval then waits for the operator's decision.
- **Frame every option by its dominant loss.** Do not weigh symmetric pros/cons
  lists — both columns fill endlessly and everything appears to weigh the same.
  Name, per option, the strongest thing you abandon by choosing it, and recommend
  the option whose loss is acceptable:

  ```markdown
  Question: <the arbitration>

  - Option A — abandons: <the strongest thing this choice gives up>
  - Option B — abandons: <the strongest thing this choice gives up>

  Recommendation: <option> — <why its loss is the acceptable one>.
  ```

  One line per option is enough. If you cannot name what an option abandons, you
  have not understood the option yet — dig further before asking.
- **Record the outcome in the plan.** Add a `## Technical arbitrations` section
  to the plan preamble (before the first phase heading) listing each resolved
  arbitration in one or two lines: the decision and the loss knowingly accepted.
  It is informational (not extracted), but it lets the executing agent and the
  reviewer read a phase without re-litigating the choice. Omit the section when
  the plan required no arbitration.
- **Questions in the preamble are optional.** A plan may also carry `## Open questions`,
  `## Arbitrated questions` and `## Decision log` sections in its preamble, before the first
  phase heading, each only when non-empty. A question follows the §9 format of the phax-spec
  skill: `### <id> — <question>`, option bullets `- <option id> — <label> — abandons: <loss>`,
  and `Recommendation: <option id> — <rationale>`; an arbitrated one also carries its
  `Decision:` block. `phax plans lint` and extraction accept these sections and read the same
  phases and required commands with or without them.
- **An arbitration you cannot settle stays an open question.** `phax artifact decide <plan>`
  answers the open questions with the operator, then writes each one, with its Decision block,
  into the arbitrated section. `phax artifact approve` refuses a plan while its open section is
  not empty, so a plan reaches Approved only once every question it raised is decided.

## Spike and discovery plans

phax is not only for feature work — it is a valid vehicle for spike / discovery /
feasibility plans. A discovery plan succeeds when it delivers **either the answers, or
the instrumentation to obtain them**. Hold the plan to that bar.

Such work fits awkwardly into the default model (autonomous agent + mechanical gate)
because a spike's value is in judgment, not in compiling code. Reconcile it like this:

- **Split deterministic scaffolding from real-world signal.** The agent authors what it
  can produce deterministically — harness scripts plus a findings-doc skeleton with
  empty `## Results` / `## Verdict` sections. The actual run (booting a VM, hitting a
  live API, observing a network block) happens out-of-band — a human or an e2e step —
  and its output is pasted into the findings doc. A closing synthesis phase
  rapatriates the judgment into a go/no-go.
- **A spike plan declares its light gate profile.** Spike artifacts (`spikes/`, docs) have
  no architecture/knip/build surface to protect, so gating them on heavy structural/product
  steps is a misleading "false green". Name under `## Gate profile` a profile of `phax.json`
  with just the honest light steps (e.g. `typecheck` to cover any TypeScript scaffolding the
  spike produces). When `phax.json` defines none, ask the operator to add one. Gates passing trivially ("à vide") is acceptable for a spike — the real signal
  lives in the findings doc, not the gate.
- **State the execution-model caveat in the plan Overview.** A phase agent runs in a
  worktree and cannot reliably self-verify real-world effects (a microVM escape, a live
  egress block). Say so explicitly, so the synthesis reads as provisional until a real
  run fills the Results sections.

## Model catalog

Each entry below is a versioned model id from the provider catalog with its effort set and status. Plan phases reference concrete model ids (e.g. `claude-sonnet-4-6`); phax resolves them natively when the execution provider serves the same family, or translates through the Claude-hub equivalence table otherwise. The catalog is the source of truth — the run-start preflight rejects any phase whose id or effort is not listed here.

### Choosing a model and effort

Cut and write every phase first. Choose its model and effort last, from what the written phase asks for.

<!-- BEGIN generated: phase-model-policy -->
- Default: `claude-sonnet-5-5` at `medium`.
- Stronger (a higher effort, or `claude-opus-5-5`): the phase must design something no code in the repository shows yet — a new state machine, an adapter to a system the code does not reach yet, a choice that crosses several parts of the architecture.
- Lighter (`claude-haiku-5-5`): the phase reproduces a pattern the code already holds, and a configured gate checks it.
<!-- END generated: phase-model-policy -->

- Any other catalog model only for a stated reason.
- Read the assignment bounds before assigning: `phax architecture` prints them after the parts, also when it exits 1 with its no-provider line. A bound names the files it covers (an architecture part, or globs), one model and an effort range.
- The first bound that matches any file the phase plans to create, edit or optionally edit governs it. With no match, the default above stands in.
- A phase conforms when it takes the governing bound's model at an effort inside the bound's range; with no governing bound, when it takes the default's model and effort exactly.
- A conforming phase has `assignmentReason: null` and no `**Assignment reason:**` line. Any other phase says why: its `assignmentReason` (headless), or an `**Assignment reason:**` line under its model and effort (by hand).
- `phax plans lint` and the run's start preflight fail an unstated departure from a bound. An unstated departure from the default is a warning. A conforming phase that carries a reason is a defect.
- A lighter model needs the detail: see "Comprehensive instructions".
- A plan that changes the catalog itself must name only models already in the shipped catalog: the run-start preflight uses the running binary's catalog, not the one the plan adds.

<!-- BEGIN generated: model-catalog -->
| ID | Family | Status | Efforts |
| --- | --- | --- | --- |
| `claude-haiku-5-5` | `claude-haiku` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-haiku-4-5-20251001` | `claude-haiku` | active | `none` |
| `claude-sonnet-5-5` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-sonnet-5` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-sonnet-4-6` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `max` |
| `claude-opus-5-5` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-opus-5` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-opus-4-8` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-fable-5-2` | `claude-fable` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-fable-5-1` | `claude-fable` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-fable-5` | `claude-fable` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `mistral-large-4-0` | `mistral-large` | by-name | `low` \| `medium` \| `high` |
| `mistral-medium-3.5` | `mistral-medium` | deprecated | `off` \| `high` |
| `gpt-6.2-sol` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-6.2-astra` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-6.1-sol` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-6.1-terra` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-6-sol` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-6-luna` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` |
| `gpt-6-astra` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-5.6-luna` | `openai-gpt` | deprecated | `low` \| `medium` \| `high` \| `xhigh` \| `max` |
| `gpt-5.6-terra` | `openai-gpt` | deprecated | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-5.6-sol` | `openai-gpt` | deprecated | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
| `gpt-5.5` | `openai-gpt` | deprecated | `low` \| `medium` \| `high` \| `xhigh` |
<!-- END generated: model-catalog -->

## Gate profile declaration

Every plan declares, before its first phase, exactly one gate profile of `phax.json` that
verifies its whole run, in a `## Gate profile` section holding the id as a code span:

```markdown
## Gate profile

`standard`
```

- `phax plans lint` and `phax run` refuse a missing, doubled or undefined declaration. Read
  `gateProfiles` in `phax.json` and choose one of the ids it defines.
- The declaration is part of the approved plan, so changing it is a revision: the plan is
  approved again before it runs.
- `phax resume` keeps the profile the run started with.
- A phase cannot have a profile of its own.
- The headless authoring prompt lists the defined profiles.

## Required commands declaration

Every plan must include a top-level `## Required commands` section that lists the
shell commands the plan needs the agent to be able to run. The section must
appear in the plan before the first phase heading.

```markdown
## Required commands

- deno fmt
- deno lint
```

Write `- (none)` when the plan introduces no new commands. The extraction model
reads this section and emits `run.requiredCommands` in `phax-plan.json`. The
preflight check in `phax run` fails the run early — before any agent spawns —
if any required command is absent from the frozen effective set (security config
∪ gate commands).

### When to declare required commands

Declare a required command whenever a phase introduces a tool, runtime, package
manager, or CLI that was **not already in use** in the repository. Examples:
Deno, Bun, pnpm, Vitest, Playwright, ESLint, Biome, Cargo, Docker, `gh`, `az`,
`terraform`. If you are not sure whether the command is already allowed, declare
it — the preflight will confirm coverage.

Do **not** declare commands that are always available in the execution environment
(e.g. `git`, standard POSIX shell builtins) unless a phase actually calls them
as agent tasks.

### Broad vs narrow allowances

A _broad_ allowance is a single token (e.g. `deno`). It covers any sub-command
(`deno fmt`, `deno lint`, `deno run …`) via the token-prefix rule.

A _narrow_ allowance is a command with sub-commands or arguments
(e.g. `deno fmt`). It is more precise but may be degraded to `enforcement:
"none"` by providers that cannot enforce per-command precision (codex, vibe).
Degraded entries are recorded in `security.json` with a `command-precision` mark
but do **not** block the run.

Prefer narrow allowances when you want to constrain the agent precisely.
Prefer broad allowances when you need the agent to run many sub-commands of the
same tool.

### Required PHAX security configuration changes

When the plan declares new required commands, add a `## Required PHAX security
configuration changes` section in the plan so the developer knows to update
`phax.json` before running:

```markdown
## Required PHAX security configuration changes

This plan requires the following commands to be added to
`security.agentCommands` in `phax.json` before running:

- `deno fmt`
- `deno lint`

Without this configuration the preflight check will fail before any agent
spawns.
```

Omit this section if the plan's `## Required commands` is `(none)`.

### `requiredCommands` as a run-level extracted field

`requiredCommands` is a **run-level** field (not per-phase). It is extracted from
the `## Required commands` section into `phax-plan.json` as
`run.requiredCommands`. The preflight checks it against the full frozen set once,
before any phase begins. A command is "covered" by a configured allowance if an
exact normalised match exists or a configured broad allowance (single token)
is a token-prefix of the required command (`deno` covers `deno fmt`).

## Planning constraints

- **Sequential only.** Phases execute one at a time; phax has no parallel
  execution mode.
- **No invented repo commands.** Gates come from the plan's declared gate profile
  in `phax.json`, not from commands written in `plan.md`. Never invent `pnpm`
  scripts or CLI commands that do not already exist in the project.
  `### Verification` says what proves the phase beyond that profile; it does not
  introduce new commands.
- **Small, committable phases.** Each phase must produce a single coherent
  commit. If the diff would be hard to review, split the phase.
- **Gate-verifiable outcomes.** Every phase must have an outcome the configured
  gates can verify mechanically (type-check, tests, lint, build, etc.).
- **Accurate file lists.** The planned-file sections must match what the phase
  actually touches; they are reconciled against git at the end of the phase.
- **A phase reads its own section.** A phase's prompt carries the plan
  preamble, its own section, an outline of every phase (id, title, planned files
  to create and edit) and its phase definition; the full plan is at
  `.phax-context/plan.md` in the worktree. So:
  - put cross-phase decisions in the preamble, such as Technical arbitrations;
  - make each section self-contained, with no bare "as in phase-02";
  - rely on the planned file lists to show other phases' footprint;
  - give every phase a `## phase-NN — Title {#anchor}` heading, numbered without
    gaps.
- **Handoff-complete.** The handoff the executing agent writes must be enough
  for the next phase to proceed without re-reading earlier phases.
- **Comprehensive instructions.** Make sure each phase has enough detail for the
  model and effort you picked to execute it successfully.
- **No phax lifecycle commands in a phase.** A phase runs inside a phase worktree,
  where phax refuses every command except `phax brief`, `phax architecture` and the read-only ones
  (`plans lint`, `artifact status`, `records explain`, …). Never instruct a phase to
  approve, complete or abandon an artifact, or to run, resume, archive or publish.
  Those steps belong to the operator, in the main checkout. In a project whose tests
  start the phax CLI as a process, those tests also run inside the phase worktree,
  so give each one its own temporary repository as its working directory.
- **Briefs are already in the prompt.** When the project configures a `brief`
  provider, each phase's first prompt carries the brief for its planned files. Do not
  restate the project's standard in the instructions. A phase that works on paths
  outside its planned files can be told to run `phax brief <path>` before editing
  them.

## What makes a good phase boundary

- One clear outcome per phase (a file, a feature, a set of tests).
- Gates from `phax.json` must be able to verify the outcome mechanically.
- Phases that share state (e.g., a port defined in phase N used in phase N+1)
  must name the exact module path in the handoff expectations.

## Anti-patterns to avoid

- Phases with no mechanical verification step (gates must be able to pass/fail).
- Vague commit subjects — the subject is used in the git log; keep it precise.
- Scope creep — "and also clean up X" in a phase that has a different primary
  objective splits reviewer attention and risks the gate failing on unrelated work.
- Skipping the `{#phase-NN-<slug>}` anchor — the extraction uses it as the
  `planMarkdownAnchor` field and will error without it.
- Parallel or overlapping phase scope — each phase must be independently
  committable; assume the previous phase is done and merged.
- Inaccurate file lists — listing files you will not touch (noisy deviations),
  omitting files you will (false deviations), or listing files you only read.
- Putting "maybe" files in the create/edit lists instead of the optional list.
- A Test strategy in prose ("add unit tests") instead of one line per guarantee with its
  size, technique, oracle and loop.
- An acceptance test that pins the code's internal design, or that judges with a generator or table
  left outside its acceptance test files.
- Silently arbitrated trade-offs — picking between viable approaches without
  asking the human, or recording the decision without the loss accepted (see
  Technical arbitrations). Symmetric pros/cons lists are the same smell in
  disguise.

## Headless authoring

Everything above describes the Markdown plan you write in an interactive session. When the
session is spawned by `phax artifact new plan <slug> --headless --brief <file|->`, the
deliverable changes: you return the **plan document** — a JSON object — and phax renders it
deterministically to the phase structure above, writes the `.md` with its JSON sidecar
beside it, seeds the extraction cache so `phax run` never re-extracts it, and commits both.
The planning doctrine does not change; only the container does.

Skill files follow the same rule (see "Editing skill files"): the `plannedFilesToCreate` /
`plannedFilesToEdit` / `optionalFilesToEdit` arrays are the declaration.

- **The JSON object is your final message**, alone: no code fence, no commentary before or
  after it. The prompt carries the authoritative JSON Schema; `phax artifact schema plan`
  prints the same schema.
- **Write no files.** phax writes, renders and commits; a file you write is not the artifact.
- **Every key is required.** Unknown keys are rejected.
- **Lists are plain arrays.** An empty list is `[]`: phax renders it as `- (none)`. Paths,
  required commands and the commit subject are plain strings — phax renders them as code
  spans; do not add backticks.

Top-level keys:

- `version`: `1`; `kind`: `"plan"`.
- `sourceSpec`: the `--spec` path given to phax, or `null` without one (the prompt says
  which). phax sets it from `--spec` regardless, so frontmatter and sidecar agree.
- `completesSpec`: `true` or `false` beside a `sourceSpec` path, `null` without one. phax
  sets it from `--last`/`--not-last` regardless.
- `run`: `{ shortName, title, requiredCommands, gateProfile }` — the extracted run fields
  (`# <Title>`, `## Required commands`, `## Gate profile`).
- `preamble`: `{ summary, requiredCommandsNote, technicalArbitrations, openQuestions,
  arbitratedQuestions }` — the prose under the title, the note after the required-commands
  list, and one string per arbitration (rendered as `## Technical arbitrations`, omitted when
  empty). `openQuestions` and `arbitratedQuestions` are required. Leave each arbitration you
  cannot settle in `openQuestions`, in the same shape as a spec's: `{ id, question, options:
  [{ id, label, abandons }], recommendation, rationale }`, with `recommendation` naming one
  option id. `other` is a reserved id, implicit on every question: never list it among the
  options and never recommend it. Settled arbitrations stay prose in `technicalArbitrations`. `arbitratedQuestions`
  is always `[]`: an authoring session arbitrates no question, and a non-empty one is refused
  as an invalid document. `phax artifact decide <plan>` answers the open questions, and
  approval waits until none is open.
- `phases`: a non-empty array, one object per phase.

A phase's keys, in the document's order: `id`, `title`, `objective`,
`detailedInstructions`, `planMarkdownAnchor`, `plannedFilesToCreate`, `plannedFilesToEdit`,
`optionalFilesToEdit`, `mode`, `acceptance`, `boundaryContracts`, `testStrategy`,
`implementationOrder`, `excludedScope`, `verification`, `expectedHandoff`, `commit`, then
`assignmentReason`, `model`,
`effort` last. Write them in that order: the phase's content first, its assignment last,
because you assign a phase only once it is written (see "Choosing a model and effort").

Each phase carries the **extracted fields** — exactly what `phax run` reads, and exactly
the cache seed:

- `id` (`phase-NN`), `planMarkdownAnchor` (`#phase-NN-<slug>`, rendered as the heading's
  `{#phase-NN-<slug>}`).
- `plannedFilesToCreate`, `plannedFilesToEdit`, `optionalFilesToEdit`: string arrays.
- `mode`, `acceptance`: write `mode: "interactive"` only on a phase meant for review (see
  [Interactive phases](#interactive-phases)), and `mode: "headless"` everywhere else. Write `acceptance: null`,
  or `acceptance: { passedBy: "phase-NN", files: [...] }` on an acceptance phase when the authoring
  prompt says an `acceptance` provider is configured (see [Acceptance phases](#acceptance-phases)).
- `commit`: `{ subject, body }`.
- `model`, `effort` (see the model catalog).

and the fields that only render the phase:

- `title` — the heading text after `phase-NN — `; phax derives the run's phase title from
  the rendered heading, as for any plan.md, so it is not part of the seed.
- `objective` — the paragraph under the model/effort lines.
- `detailedInstructions`, `implementationOrder` (rendered numbered), `excludedScope`:
  string arrays.
- `boundaryContracts`: a string, or `null` for a phase that crosses no boundary — the
  section is then omitted rather than filled.
- `testStrategy`: an array of test lines `{ guarantee, size, technique, oracle, loop, criterion }`,
  every key required and `criterion` null when the line names none; `[]` for a phase that tests
  nothing. See [Test strategy](#test-strategy).
- `verification`, `expectedHandoff`: strings.
- `assignmentReason` — why the phase leaves its governing bound or the default assignment, rendered as an
  `**Assignment reason:**` line under its effort line. Put each departure's reason in that
  phase's `assignmentReason`, and `assignmentReason: null` on every phase that conforms to its governing
  bound (or, with none, takes the default). Never put a
  reason in `preamble.technicalArbitrations`.

## Example well-formed phase

```markdown
## phase-03 — Run folder model and atomic writes {#phase-03-run-folder}

**Recommended model:** claude-sonnet-5-5
**Recommended effort:** medium

Introduce the run-folder model and atomic file writes so later phases have a
durable place to persist run state.

### Detailed instructions

- Add `createRunFolder(shortName, …)` returning the run path.
- Route all writes through an atomic write helper.

### Planned files to create

- `src/app/runFolder.ts`
- `tests/unit/runFolder.test.ts`

### Planned files to edit

- `src/app/index.ts`

### Optional files that may be edited

- (none)

### Test strategy

- a run folder is created with its layout, and a second create of the same name is refused
  — medium · example · expected tree and typed error · in-phase
- an interrupted write leaves the previous file whole — medium · example · file content
  before and after · in-phase

### Excluded scope

- Phase-level worktree creation (phase-04).

### Verification

- The unit test creates the same run twice in a temporary directory: the second call is
  refused with the typed error and the first run folder is unchanged.

### Expected handoff content

- The exact path `src/app/runFolder.ts` and the `createRunFolder` signature.
- Any deviation from the planned file lists, with the reason.

### Commit subject

feat(run): add run folder model and atomic writes

### Commit body

Add createRunFolder and an atomic write helper so later phases can persist run
state durably. Covered by a unit test exercising the folder layout.
```

---

# Headless authoring — output contract

You are authoring the plan `manual-entry` in a headless session spawned by `phax artifact new plan --headless`.

- No architecture provider is configured: do not run `phax architecture`; read the architecture from the code and its documentation (README, CLAUDE.md or equivalent).
- No acceptance provider is configured: declare no acceptance phase; every phase's `acceptance` is null.
- Return ONLY a JSON object valid against the plan document JSON Schema below.
- No code fences, no Markdown, no commentary before or after the JSON.
- Write no files: phax renders the Markdown artifact from your JSON, writes it and commits it.
- The JSON object is your final message.
- `other` is a reserved id, implicit on every question: never list an option with the id `other`, and never recommend it.
- Set `sourceSpec` to `docs/specs/2612140931-manual-entry.md`.
- Set `completesSpec` to `true`.
- On each test line that proves one of the source spec's acceptance criteria, set `criterion` to that criterion's id, from the list under "Source spec acceptance criteria" below; a line that proves none has `criterion` null.
- Leave each technical arbitration you cannot settle as an open question in `preamble.openQuestions`, in the same shape as a spec's: `id`, `question`, `options` (each with `id`, `label` and `abandons`), `recommendation` naming one option id, and `rationale`. The operator answers them before the plan is approved.
- Settled arbitrations stay prose in `preamble.technicalArbitrations`.
- Set `preamble.arbitratedQuestions` to `[]`: an authoring session arbitrates no question.

## plan document JSON Schema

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

## Gate profiles defined in phax.json

Declare exactly one of them as `run.gateProfile`; phax renders it as the plan's `## Gate profile` section.

standard
  every-phase  pnpm typecheck
  every-phase  pnpm exec tsc --showConfig -p tsconfig.json | pnpm holdline tsconfig check --base origin/main
  every-phase  pnpm exec tsc --showConfig -p tsconfig.test.json | pnpm holdline tsconfig check --project tsconfig.test.json --base origin/main
  every-phase  pnpm exec oxlint --type-aware --report-unused-disable-directives-severity=error -f json . | pnpm holdline oxlint check --base origin/main
  every-phase  pnpm format:check
  every-phase  pnpm test
  every-phase  pnpm exec knip --production --strict --no-exit-code --reporter @lbdremy/holdline/knip-reporter | pnpm holdline knip check --report reports/knip-default.json --report - --base origin/main
  every-phase  steme audit --format phax

## Source spec (docs/specs/2612140931-manual-entry.md)

---
status: Approved
date: 2026-12-14
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
approved:
  date: 2026-12-14
  baseline: 188d64a
---
# A command's manual entry, written by hand, as its help_md

## 1. Context

A command declares three texts today: its `summary` (the line a list of commands shows), its `help` (what `--help` prints after the summary), and its `topics` (the long help by topic, printed one at a time by `<program> help <command> <topic>`), beside its `examples`. A group declares a `summary`, a `help` and `examples`.

The usage spec, printed by `--usage-spec` (or the program's usage flag), writes them on each `cmd` node: `help` from the summary, `long_help` from the help — or the summary when the command has none — followed, when the program labels its codes, by an `Exit codes:` Markdown list, then by each topic in full under `### <name>`, separated by blank lines; one `example` node per example. A group's node carries `help` from its summary and `long_help` from its help. For a command with a help, an example and labelled exit codes the spec holds today:

    cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" {
        example "site build --out public"
        flag "--out <out>" help="Where to write the pages"

usage 7.5.0, the version the repository pins, reads a third text on a `cmd` node: `help_md`. Its Markdown generator writes `help_md` as the entry's text, where the long help would be, and falls back to `long_help`, then to `help`, when there is none. Its man page ignores `help_md` and prints the long help. usage also reads `help_md` on a flag or an argument (its line in the entry's list), and `before_help_md` / `after_help_md` on a command (above its usage line, after its flags).

A definition the runner cannot write stops the program before anything runs, with the program's `defect` code and a line naming the command: a topic with no text is one such case. The conformance suite holds a runner in another language to the same usage spec, case by case, under ids that are never edited once released.

Ground read:

- `docs/briefs/manual-entry.md` — The brief: the three texts of a command, usage's fields as 7.5.0 renders them, what is settled and what is open.
- `src/contracts/command.ts` — CommandDef's texts today: summary, help, examples, topics; Grouping's summary, help, examples.
- `src/internal/usage.ts` — How the spec writes a command (help from the summary, long_help from longHelpOf: help or summary, then the Exit codes list, then each topic under ### <name>) and a group (help, long_help, example nodes); the KDL quoting every string goes through.
- `src/internal/define.ts` — defineGroup's declared fields: name, summary, help, examples, retired, commands.
- `src/internal/runner/run.ts` — topicsMisdeclared and its neighbours: a misdeclared definition stops the program with the defect code and a line naming the command, e.g. `error: <command> declares the topic '<name>' with no text`.
- `src/internal/conformance/cases.ts` — usage.from-definitions checks a group's header line byte for byte; usage.command-env and usage.command-env-undescribed show the shape of a usage case and of a misdeclaration case.
- `docs/briefs/exit-codes-in-the-spec.md` — The next item: exit codes as exit_code nodes; it decides whether the Exit codes list leaves long_help.
- `docs/roadmap.md` — manual-entry is the first item of the queue, through a spec.
- `README.md` — Says a manual is generated from the usage spec printed by --usage-spec.

## 2. Problem

The library writes no `help_md`, so every program's reference — usage's Markdown generated from the spec — is its `--help` text printed again. A help is written for someone at the terminal in the middle of a task: short, standing alone, without the context or the reasons a reader of the reference wants before or after using the command. GNU's coding standards call compiling a manual from the help strings "a fundamental mistake" for that reason. A program author who wants a reference that reads as a manual has no place to write it: the only way today is to lengthen the help, which makes `--help` worse for the person at the terminal.

## 3. Product goal

A command, and a group, can declare a manual entry: a Markdown text written by hand for the reference. The usage spec writes it as the node's `help_md`, so the reference generated from the spec reads as a manual, while `--help`, `-h`, the topics and the man page print what they print today. A command or group that declares none gets exactly the spec it gets today.

> The manual entry is the author's own text for the reference: the library writes it where usage reads it, never derives it, and never shows it at the terminal.

## 4. Terminology

- **manual entry** — A Markdown text a command or a group declares for the reference, written by hand. Distinct from its summary (a list's line) and its help (what `--help` prints).
- **reference** — A program's Markdown documentation as usage generates it from the usage spec (`usage generate md`); never edited by hand.
- **long help** — The `long_help` the usage spec writes on a `cmd` node: for a command, its help (or summary), then its Exit codes list when the program labels its codes, then its topics; for a group, its help.
- **tail** — What a command's long help writes after its help: the Exit codes list (when the program labels its codes) and each topic under `### <name>`, separated by blank lines. Empty for a command with neither.
- **help_md** — usage's property on a `cmd` node holding the entry's Markdown text; its Markdown generator prefers it to `long_help`, its man page ignores it.

## 5. Functional requirements

### 5.1 A command's manual entry in the usage spec

WHEN a command declares a manual entry THE usage spec SHALL write a `help_md` property on the command's `cmd` node, after its `long_help` property.

### 5.2 The tail follows the manual entry

WHEN a command that declares a manual entry has a non-empty tail THE usage spec SHALL write its `help_md` as the manual entry, a blank line, then the tail exactly as its `long_help` writes it.

### 5.3 A group's manual entry in the usage spec

WHEN a group declares a manual entry THE usage spec SHALL write it as the `help_md` property of the group's `cmd` node, after its `long_help` property and before `subcommand_required`.

### 5.4 Written as declared

The usage spec shall write a manual entry's text as declared, unchanged, quoted with the same KDL escapes as every other string of the spec.

### 5.5 No manual entry, no help_md

The usage spec shall write no `help_md` on the node of a command or a group that declares no manual entry, so that node is byte for byte what the library writes today.

### 5.6 The terminal never shows the manual entry

The runner shall write no part of a manual entry in `-h`, `--help`, `<program> help <words>`, a topic's help, or the spec's `help` and `long_help` properties.

### 5.7 An empty manual entry stops the program

IF a command or a group declares a manual entry that is empty or only whitespace THEN the runner SHALL stop the program before any command runs, with the program's `defect` code and a line on stderr naming the command or group by its full name.

### 5.8 A runner in another language writes the same

The conformance suite shall hold new cases, under new ids, that check a runner writes a command's and a group's `help_md` as this spec states, writes none where none is declared, and stops the program on an empty manual entry.

## 6. Surface

### package: defineCommand({ manual }) — indicative

Summary: A command can declare its manual entry, a Markdown text for the reference, beside its summary and its help.

before:

    defineCommand({
      name: "build",
      summary: "Build the site",
      help: "Builds every page into out/, then checks the links.",
      examples: ["site build --out public"],
      ...
    })

after:

    defineCommand({
      name: "build",
      summary: "Build the site",
      help: "Builds every page into out/, then checks the links.",
      manual:
        "Writes every page of the site into `out/`, then follows each link.\n\n" +
        "A broken link fails the build, so a published site never points nowhere.",
      examples: ["site build --out public"],
      ...
    })

### package: defineGroup({ manual }) — indicative

Summary: A group can declare its manual entry, which the reference shows for the group in place of its help.

before:

    defineGroup({
      name: "site",
      summary: "Build and serve the site",
      help: "Commands that read the pages under src/.",
      commands: [build, serve],
    })

after:

    defineGroup({
      name: "site",
      summary: "Build and serve the site",
      help: "Commands that read the pages under src/.",
      manual: "The site commands read Markdown under `src/` and write HTML under `out/`.",
      commands: [build, serve],
    })

### file: the usage spec (--usage-spec) — normative

Summary: The usage spec carries each declared manual entry as `help_md`, so `usage generate md` writes the reference from it.

before:

    cmd site help="Build and serve the site" long_help="Commands that read the pages under src/." subcommand_required=#true {
        cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" {
            example "site build --out public"
            flag "--out <out>" help="Where to write the pages"

after:

    cmd site help="Build and serve the site" long_help="Commands that read the pages under src/." help_md="The site commands read Markdown under `src/` and write HTML under `out/`." subcommand_required=#true {
        cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" help_md="Writes every page of the site into `out/`, then follows each link.\n\nA broken link fails the build, so a published site never points nowhere.\n\nExit codes:\n\n- `0` built" {
            example "site build --out public"
            flag "--out <out>" help="Where to write the pages"

### cli: usage generate md — indicative

Summary: The reference generated from the spec opens each entry with the manual entry instead of the --help text.

before:

    ## `site build`

    - **Usage**: `site build [--out <out>] [--json] [--json-schema]`

    Builds every page into out/, then checks the links.

    Exit codes:

    - `0` built

after:

    ## `site build`

    - **Usage**: `site build [--out <out>] [--json] [--json-schema]`

    Writes every page of the site into `out/`, then follows each link.

    A broken link fails the build, so a published site never points nowhere.

    Exit codes:

    - `0` built

### cli: a program with an empty manual entry — indicative

Summary: A program whose command or group declares an empty manual entry stops before running anything and names it.

    $ site build
    error: site build declares a manual with no text
    $? = <the program's defect code>

## 7. Non-goals

- The exit codes as usage `exit_code` nodes, and whether the Exit codes list leaves `long_help` and `help_md`: that is `exit-codes-in-the-spec`.
- A manual text on a flag or an argument (usage's `help_md` on `flag` and `arg` nodes).
- `before_help_md` and `after_help_md`.
- Deriving a manual entry from the help, the summary or the topics when a command declares none: usage's own fallback stays.
- Any change to `--help`, `-h`, `<program> help`, the topics, the man page, the contracts catalogue or `--json-schema`.
- Validating the manual entry's Markdown beyond its being non-empty.
- Pages that explain several commands at once: they are documentation pages, not reference entries.
- Writing the manual entries of phax's and holdline's commands.

## 8. Acceptance criteria

### A command's manual entry is its help_md

Given a program whose command `build` declares a help "Builds every page." and a manual entry "Writes every page of the site.", with no labelled exit codes and no topics, when `--usage-spec` runs, then the `cmd build` node's header line is `cmd build help="Build the site" long_help="Builds every page." help_md="Writes every page of the site." {`, and it exits 0 with nothing on stderr. (refs §5.1, §5.4)

### The exit codes and topics follow the manual entry

Given a program that labels its codes, and a command `build` declaring a help, a manual entry "Writes the site." and a topic `links` with text "Every link is followed.", when `--usage-spec` runs, then the node's `help_md` decodes to "Writes the site.\n\nExit codes:\n\n- `0` <label>\n\n### links\n\nEvery link is followed.", the same text as its `long_help` with the help replaced by the manual entry. (refs §5.2)

### A group's manual entry is its help_md

Given a group `site` declaring a summary, a help and a manual entry "The site commands.", when `--usage-spec` runs, then the group's header line is `cmd site help="<summary>" long_help="<help>" help_md="The site commands." subcommand_required=#true {`. (refs §5.3)

### The manual entry is written as declared

Given a command whose manual entry holds Markdown with backticks, a double quote, a backslash, a tab and two paragraphs, when `--usage-spec` runs and its `help_md` is read back as a KDL string, then the value read back equals the declared manual entry character for character. (refs §5.4)

### No manual entry, the spec of today

Given a program none of whose commands and groups declares a manual entry, when `--usage-spec` runs, then the spec holds no `help_md` and is byte for byte the spec the library wrote before the change. (refs §5.5)

### The terminal never prints the manual entry

Given a program with `helpCommand`, whose command `build` declares a manual entry, a help and a topic, in a group that declares a manual entry, when `build --help`, `build -h`, `help build`, `help build <topic>` and the group alone with `--help` run, then no output on stdout or stderr contains the text of either manual entry, and each output equals the one the same program writes without manual entries. (refs §5.6)

### The spec's help and long_help ignore the manual entry

Given a command declaring a help and a manual entry, when `--usage-spec` runs, then its `help` and `long_help` properties are those the same command writes without a manual entry. (refs §5.6)

### An empty manual entry on a command stops the program

Given a program with a command `ok` and a command `bare` whose manual entry is "", or " \t\n", when `ok` is called, then the call exits the program's `defect` code, stderr names `bare`, and `ok` never runs. (refs §5.7)

### An empty manual entry on a group stops the program

Given a program with a command `ok` and a group `site` whose manual entry is only whitespace, when `ok` is called, then the call exits the program's `defect` code, stderr names `site`, and `ok` never runs. (refs §5.7)

### The suite holds a runner to the same help_md

Given the conformance suite after the change, when it runs against the package's own runner, then new cases (ids indicative: `usage.manual-entry`, `usage.manual-entry-empty`) check the command and group header lines of ac-cmd-help-md and ac-group-help-md byte for byte, the tail of ac-cmd-tail, the absence of `help_md` when none is declared, and the stop of ac-empty-command and ac-empty-group, and they pass; no released case is edited. (refs §5.8, §5.1, §5.3, §5.5, §5.7)

## 9. Open questions

None.

## 9b. Arbitrated questions

### q-name — What is the field called on a command and a group?

- manual — `manual`, what the text is for the reader — abandons: the one-to-one match with usage's name: a reader going from a definition to its spec must learn that `manual` is written as `help_md`
- help-md — `helpMd`, usage's name — abandons: saying what the text is for: the contract borrows one generator's spelling, and `helpMd` reads as "the help, in Markdown" — the very conflation of help and manual this change exists to undo

Recommendation: manual — The contract names a command's texts by their reader (`summary`, `help`, `topics`), not by where a tool writes them; the mapping to `help_md` is one line of the usage writer and one sentence of documentation, a loss paid once.

Decision: manual — by operator (Rémy Loubradou), 2026-12-14
Why: The contract names a command's texts by their reader (`summary`, `help`, `topics`), not by where a tool writes them; the mapping to `help_md` is one line of the usage writer and one sentence of documentation, a loss paid once. Advocate: The strongest case for help-md: a definition and the spec it produces would share one name, so an author who knows usage's `help_md` would find the field at once and learn nothing new. Principles: S1, S10, C5. Reversibility: costly. Revised: none.

### q-scope — Which elements declare a manual entry: commands only, commands and groups, or flags and arguments too?

- commands-and-groups — Commands and groups — abandons: a flag's or an argument's line in the reference stays its `--help` line
- commands-only — Commands only — abandons: a group's reference entry stays its `--help` text, so a program's reference opens each group with terminal prose
- every-element — Commands, groups, flags and arguments — abandons: a small contract: a flag's and an argument's help comes from its schema's `description`, so a manual text there needs a new schema annotation on every field, for a line that almost always reads the same in both places

Recommendation: commands-and-groups — A group is an entry of the reference like a command, and declares its help the same way, so its manual entry costs one field; a flag's line is short enough that the help serves the reference too, and its loss can be bought later without breaking anything.

Decision: commands-and-groups — by operator (Rémy Loubradou), 2026-12-14
Why: A group is an entry of the reference like a command, and declares its help the same way, so its manual entry costs one field; a flag's line is short enough that the help serves the reference too, and its loss can be bought later without breaking anything. Advocate: The strongest case for every-element: usage reads `help_md` on flags and arguments too, and only covering them lets the whole reference read as a manual, with no terminal line left in any list. Principles: S1, C5. Reversibility: cheap. Revised: none.

### q-placement — Does a command declare `before_help_md` and `after_help_md` beside its manual entry, or is one text enough?

- one-text — One text, written as `help_md` — abandons: placing prose above the usage line or after the flags list in the reference
- three-texts — Three texts: the manual entry, a text before, a text after — abandons: a contract free of one generator's layout: two more fields whose meaning is a position in usage's Markdown and that its man page ignores

Recommendation: one-text — The manual entry is one text the author reads top to bottom; positions around the flags list are layout of usage's generator, and adding them later is a new optional field, never a break.

Decision: one-text — by operator (Rémy Loubradou), 2026-12-14
Why: The manual entry is one text the author reads top to bottom; positions around the flags list are layout of usage's generator, and adding them later is a new optional field, never a break. Advocate: The strongest case for three-texts: a manual page often closes with remarks that only make sense after the flags are listed, and one text placed above them cannot say those where the reader needs them. Principles: S1, S5. Reversibility: cheap. Revised: none.

### q-tail — When a command declares a manual entry, do its Exit codes list and its topics follow it in `help_md`, given the reference no longer shows its `long_help`?

- tail-as-long-help — The manual entry, then the tail exactly as `long_help` writes it — abandons: a `help_md` that is wholly the author's text: the library adds the codes and the topics after it, and the author cannot place them elsewhere in the entry
- manual-alone — The manual entry alone — abandons: the topics and the exit codes of every command that declares a manual entry leave its reference, unless the author restates them by hand, where they drift from what `--help` prints
- manual-plus-topics — The manual entry, then the topics, without the exit codes — abandons: the exit codes in the reference of every command that declares a manual entry, until `exit-codes-in-the-spec` writes them as nodes

Recommendation: tail-as-long-help — Adding a manual entry must not take anything out of the reference; the topics are already long-form text, not the terse help GNU warns against, and the Exit codes list is the library's own data. `exit-codes-in-the-spec` then removes the list from both properties in one step.

Decision: tail-as-long-help — by operator (Rémy Loubradou), 2026-12-14
Why: Adding a manual entry must not take anything out of the reference; the topics are already long-form text, not the terse help GNU warns against, and the Exit codes list is the library's own data. `exit-codes-in-the-spec` then removes the list from both properties in one step. Advocate: The strongest case for manual-alone: the entry is written by hand and should be exactly what its author wrote, with nothing the library appends and the author cannot move or reword. Principles: S1, C3, S4. Reversibility: costly. Revised: none.

### q-conformance — What must a runner in another language write for a conformance case to pass?

- exact-line — The `cmd` node's header line byte for byte: `help`, `long_help`, `help_md`, then `subcommand_required` for a group — abandons: a runner's freedom to order a node's properties as it likes, which KDL itself does not constrain
- property-value — A `help_md` property whose decoded value matches — abandons: byte-for-byte equality of the two runners' specs, which the existing usage cases hold (a group's header line is checked exactly)

Recommendation: exact-line — The suite's promise is that two runners write the same spec; the existing cases check header lines exactly, and a fixed property order costs a second runner nothing.

Decision: exact-line — by operator (Rémy Loubradou), 2026-12-14
Why: The suite's promise is that two runners write the same spec; the existing cases check header lines exactly, and a fixed property order costs a second runner nothing. Advocate: The strongest case for property-value: KDL gives property order no meaning, so a byte-for-byte check can fail a runner whose spec every KDL reader reads identically. Principles: S1, C1, C2. Reversibility: costly. Revised: none.

## 10. Implementation-planning note

Settled:

- Written by hand, never derived: no `help_md` is written for a command or group without a manual entry, and usage's fallback stays.
- The manual entry is Markdown, as usage renders it; the library checks only that it is not empty.
- The reference stays generated from the spec, never edited.
- `--help`, `-h`, the help command, the topics, the man page, the catalogue and `--json-schema` are unchanged.
- The KDL a command or group writes (property name `help_md`, its place after `long_help`, before `subcommand_required`) is normative; the field's TypeScript name is indicative until q-name is decided.

Left open:

- The answers to q-name, q-scope, q-placement, q-tail and q-conformance; the requirements are written for each one's recommended option, and cmd-tail and group-help-md are rewritten or dropped if the decision differs.
- The exact wording of the empty-manual line, and the conformance case ids.
- How `exit-codes-in-the-spec` later treats the Exit codes list in `help_md`: that spec decides it for both properties.

Constraints:

- A released conformance case is never edited: the behaviour is checked by new cases.
- The contract stays free of the runner, and the conformance suite free of Node and of a test runner (src/package.test.ts).
- The empty-manual stop joins the program's existing misdeclaration checks, before any command runs, as the empty topic does.
- Code is done when `mise exec -- pnpm check:full` passes, with no baseline entry added and no disable comment.
- The change updates docs/roadmap.md, ticking `manual-entry`.
- The doc comments of the new fields say what the text is for, where the spec writes it, and that the terminal never shows it.

## 11. Docs page

Page: README.md, a section on a command's texts beside the paragraph on `--usage-spec`

Reader: A program author deciding what to write in a command's summary, help, topics and manual entry, and wanting the generated reference to read as a manual.

Example: const build = defineCommand({
  name: "build",
  summary: "Build the site",
  help: "Builds every page into out/, then checks the links.",
  manual:
    "Writes every page of the site into `out/`, then follows each link.\n\n" +
    "A broken link fails the build, so a published site never points nowhere.",
  ...
});

// site --usage-spec > site.usage.kdl
// usage generate md -f site.usage.kdl --out-file docs/reference.md
// docs/reference.md opens `site build` with the manual entry; `site build --help` prints the help.

## 12. Decision log

- 2026-12-14 q-name decided manual — operator (Rémy Loubradou)
- 2026-12-14 q-scope decided commands-and-groups — operator (Rémy Loubradou)
- 2026-12-14 q-placement decided one-text — operator (Rémy Loubradou)
- 2026-12-14 q-tail decided tail-as-long-help — operator (Rémy Loubradou)
- 2026-12-14 q-conformance decided exact-line — operator (Rémy Loubradou)

## Source spec acceptance criteria (docs/specs/2612140931-manual-entry.md, ids from its JSON sidecar)

- `ac-cmd-help-md` — A command's manual entry is its help_md
- `ac-cmd-tail` — The exit codes and topics follow the manual entry
- `ac-group-help-md` — A group's manual entry is its help_md
- `ac-verbatim` — The manual entry is written as declared
- `ac-absent` — No manual entry, the spec of today
- `ac-terminal` — The terminal never prints the manual entry
- `ac-terminal-spec` — The spec's help and long_help ignore the manual entry
- `ac-empty-command` — An empty manual entry on a command stops the program
- `ac-empty-group` — An empty manual entry on a group stops the program
- `ac-conformance` — The suite holds a runner to the same help_md

## Brief

`manual-entry`: a command declares its manual entry, a text written by hand for the reference, and the usage spec
writes it as the command's `help_md`. The reference generated from the spec then reads as a manual entry, not as the
`--help` text printed again.

## Why

A command has three texts, each written for a different reader at a different moment. Its summary is the line a
list of commands shows. Its help is what `--help` prints to someone at the terminal, in the middle of a task. Its
manual entry is what someone reads in the reference before or after using it, with room for context and for the
reasons behind a behaviour. GNU's coding standards call compiling a manual from the help strings "a fundamental
mistake", because a string written to stand alone reads wrong in a manual.

usage keeps the three apart: `help` for `-h`, `long_help` for `--help`, `help_md` for the generated Markdown. Its
Markdown generator falls back from `help_md` to the long help, then to the help. The library writes no `help_md`
today, so every program's reference is its `--help` text, the case GNU names.

## What exists (read it; do not restate it)

- **The texts a command declares today:** `summary`, `help`, `examples` and `topics`, in
  [`src/contracts/command.ts`](../../src/contracts/command.ts) (`CommandDef`), and a group's `summary`, `help` and
  `examples`.
- **How the spec writes them:** [`src/internal/usage.ts`](../../src/internal/usage.ts): `help` from the summary,
  `long_help` from the help, the topics and the exit codes (`longHelpOf`), one `example` node per example.
- **usage's fields, as usage 7.5.0 renders them** (the version `mise.toml` pins; checked on 2026-12-14 with
  `usage generate md` and `usage generate manpage` on a sample spec):
  - `help_md` on a command or a group is the entry's text, written where the long help would be. Without it, the
    generator falls back to the long help, then to the help.
  - `help_md` on a flag or an argument is its line in the entry's Flags or Arguments list, in place of its help.
  - `before_help_md` is written above the entry's usage line, `after_help_md` after its flags.
  - The man page ignores every `help_md` and prints the long help.
- **What the spec holds today** for a command with a help, an example and labelled exit codes (the library's own
  output):

  ```kdl
  cmd build help="Build the site" long_help="Builds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built" {
      example "site build --out public"
      flag "--out <out>" help="Where to write the pages"
  ```

  Once a command has a `help_md`, the reference no longer shows its long help, so the exit codes list and the topics
  that the long help carries would leave the reference unless the `help_md` carries them too.
- **How a misdeclared definition stops the program:** a topic with no text, for one, stops it before anything runs,
  with the program's `defect` code and a line naming the command (`topicsMisdeclared` in
  [`src/internal/runner/run.ts`](../../src/internal/runner/run.ts)).
- **The conformance suite already checks the usage spec** (`usage.from-definitions` and its neighbours in
  [`src/internal/conformance/cases.ts`](../../src/internal/conformance/cases.ts)), so a case can hold a runner in
  another language to the same `help_md`.

## Settled (do not reopen)

1. **Written by hand, never derived.** The manual entry is its own text. When a command declares none, the spec
   writes no `help_md` and usage falls back as it does today; the library never builds one from the help.
2. **Markdown.** The text is written in Markdown, as usage renders it.
3. **The reference stays generated.** A program's reference is usage's output from the spec, never edited.

## Open questions

- **The field's name on a command:** `manual` (what it is for the reader) or `helpMd` (usage's name).
- **Groups, flags and arguments:** whether they declare a manual text too, since usage reads `help_md` on each.
- **`before_help_md` and `after_help_md`:** whether a command declares them, or whether one text is enough.
- **Topics:** whether a topic's text also belongs in the manual entry, or stays in the long help only.
- **A conformance case:** what a runner in another language must write, so that both write the same spec.

## Out of scope

- The exit codes as usage nodes (`exit-codes-in-the-spec`).
- Pages that explain several commands at once: they are documentation pages, not reference entries.
- Writing the texts of phax's and holdline's commands: each program does it once it depends on the package.
