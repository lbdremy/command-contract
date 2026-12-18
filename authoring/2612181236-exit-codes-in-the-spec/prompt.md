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

You are authoring the plan `exit-codes-in-the-spec` in a headless session spawned by `phax artifact new plan --headless`.

- No architecture provider is configured: do not run `phax architecture`; read the architecture from the code and its documentation (README, CLAUDE.md or equivalent).
- No acceptance provider is configured: declare no acceptance phase; every phase's `acceptance` is null.
- Return ONLY a JSON object valid against the plan document JSON Schema below.
- No code fences, no Markdown, no commentary before or after the JSON.
- Write no files: phax renders the Markdown artifact from your JSON, writes it and commits it.
- The JSON object is your final message.
- `other` is a reserved id, implicit on every question: never list an option with the id `other`, and never recommend it.
- Set `sourceSpec` to `docs/specs/2612141742-exit-codes-in-the-spec.md`.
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

## Source spec (docs/specs/2612141742-exit-codes-in-the-spec.md)

---
status: Approved
date: 2026-12-14
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
approved:
  date: 2026-12-18
  baseline: 4b37cba
---
# A command's exit codes as exit_code nodes in the usage spec

## 1. Context

A program can label its exit codes with `exitLabels`. Every command then gets two things. Its `--help` ends with an `Exit codes:` block that lists 0 and every code from the command's `exits` and `verdicts`, each with its label. Its usage-spec node gets the same codes as a Markdown list (``- `0` the site was built``). Since `manual-entry`, that list sits in two properties: at the end of `long_help`, and, when the command declares a manual entry, in `help_md` after the entry and before the topics. A program with no labels gets neither the block nor the list. When labels are declared, a declared code with no label stops the program.

The root of the spec states the program's own codes, `refused` and `defect`, in an `after_long_help` text that every program gets, labelled or not:

    after_long_help "Exit codes:\n  2  refused: an unknown command, an undeclared argument or option, an input that does not decode\n  70  defect: what no command declared, a bug"

usage 7.5.0 reads an `exit_code <code> "<meaning>"` node under a command and at the root. As checked on 2026-12-14:
- `usage generate md` renders a command's nodes as a `### Exit Status` table (Code, Meaning) inside its entry. It renders root nodes as an `## Exit Status` table of their own, and also copies them into every command's table, ahead of the command's own codes and unsorted: a command with 0 and 3 under a root with 2 and 70 shows 2, 70, 0, 3.
- `usage generate json` keeps the root's `exit_codes` separate from each command's.
- The man page writes the root's codes as an `EXIT STATUS` section, but a command's codes only as its text has them.
- A command whose text holds the list and which also has nodes shows its codes twice in the Markdown reference.

Ground read:

- `docs/briefs/exit-codes-in-the-spec.md` — The brief: what usage 7.5.0 does with exit_code nodes (checked 2026-12-14), the two settled points and the three open questions.
- `src/internal/usage.ts` — exitCodesText puts the Markdown list into a command's tail, which goes into both long_help and help_md (tailOf, longHelpOf, helpMdOf). exitsNode writes the root's refused and defect codes as an after_long_help text.
- `src/internal/shapes.ts` — declaredCodes gives 0 plus every code in exits and verdicts, in ascending order, each once. exitCodesOf adds the program's labels to them and gives nothing when the program has no exitLabels.
- `src/adapters/commander.ts` — exitCodesBlock: the Exit codes: block at the end of a command's --help, with the codes padded to the widest.
- `src/contracts/command.ts` — Program.exitLabels: when it is declared, a code a command declares without a label stops the program.
- `src/internal/runner/run.ts` — exitLabelMissing: the runner's check that every declared code is labelled when the program labels codes.
- `src/internal/conformance/cases.ts` — usage.program-exits pins the root's after_long_help. usage.manual-entry pins the Exit codes: list in long_help and help_md (manualTail). exits.refused-shared lets a command map an error to the refused code.
- `README.md` — "A command's texts" says the reference follows the manual entry with the exit codes, then with the topics.
- `docs/roadmap.md` — exit-codes-in-the-spec is the open item under "Now". first-release comes after it, so the package is not yet released.

## 2. Problem

In the usage spec, a command's exit codes are prose inside a text. A tool reading the spec cannot get them as data. `usage generate json` has no `exit_codes` for the command, and the Markdown reference shows a bullet list in the entry's text where usage would render an Exit Status table. The program's own codes, `refused` and `defect`, have the same problem: they are a pre-formatted text at the root that no tool can read as codes. Writing nodes alongside the list does not fix this, because the Markdown reference then shows each code twice. The spec has to move the codes from prose into nodes.

## 3. Product goal

The usage spec carries every exit code as an `exit_code` node. Every program labels its codes, so every command's codes go in the command's block. The program's `refused` and `defect` codes go at the root. A reader of the spec, whether usage's Markdown generator, its JSON or any other tool, gets the codes as data, and the reference shows each command's codes once, as its Exit Status table. The terminal's `--help` keeps its Exit codes: block as it is written today.

> In the usage spec, an exit code is an exit_code node, never a line of prose.

## 4. Terminology

- **exit_code node** — usage's KDL node `exit_code <code> "<meaning>"`: an integer and a quoted meaning. It sits as a child of a `cmd` block or at the root of the spec.
- **exit labels** — The program's `exitLabels`: a label for 0 and for every code its commands declare. Every program declares them.
- **a command's codes** — 0, then every code in the command's `exits` and `verdicts`, in ascending order, each once, each with the program's label. This is what `exitCodesOf` gives, and the one source for both the help and the spec.
- **the program's codes** — The `refused` and `defect` codes of the program's `exits`. Any command can answer them, and the runner owns them.
- **the Exit codes: list** — The Markdown list (``Exit codes:`` then ``- `<code>` <label>`` lines) that the usage spec appends today to a command's `long_help` and `help_md`.
- **the Exit codes: block** — The plain-text block at the end of a command's `--help` (`Exit codes:` then `  <code>  <label>` lines).

## 5. Functional requirements

### 5.1 A program declares a label for every code

The system SHALL require, at type checking, that a program given to `defineProgram` declares in `exitLabels` a label for 0 and for every code its commands declare.

### 5.2 A missing label stops the program

IF a program that bypasses the types reaches the runner without a label for 0 or for a code one of its commands declares THEN the runner SHALL stop the program with its `defect` code, naming the command and the code, before it answers anything.

### 5.3 Every command's codes as nodes

The usage spec SHALL write, in each command's block, one `exit_code <code> "<label>"` node for each of the command's codes, in ascending order, each once, with the label written as a KDL string the way the spec's other strings are written.

### 5.4 Only commands carry command codes

The usage spec SHALL write no `exit_code` node in a group's block or in the help command's tree.

### 5.5 The list leaves the texts

The usage spec SHALL write no Exit codes: list in a command's `long_help` or `help_md`. The command's help, its manual entry and its topics stay exactly as the command declares them.

### 5.6 The program's codes at the root

The usage spec SHALL write the program's codes as two root `exit_code` nodes before its first command: first `refused`, meaning `refused: an unknown command, an undeclared argument or option, an input that does not decode`, then `defect`, meaning `defect: what no command declared, a bug`.

### 5.7 The root's exits text leaves

The usage spec SHALL write no root `after_long_help` that lists the program's codes.

### 5.8 --help keeps its block

WHEN a command is called with `--help`, THE runner SHALL end its help with the Exit codes: block, written byte for byte as it is today for a program that labels its codes.

### 5.9 Help and spec agree

For every command, the `exit_code` nodes the usage spec writes and the Exit codes: block its `--help` prints SHALL list the same codes, with the same labels, in the same order.

## 6. Surface

### package: `defineProgram`'s `exitLabels` — normative

Summary: A program must now label 0 and every code its commands declare, and the type checker rejects a program that does not.

before:

    defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 2, defect: 70 },
      commands: [build], // build declares exits: { BrokenLink: 3 }
    })

after:

    defineProgram({
      name: "site",
      version: "1.0.0",
      exits: { refused: 2, defect: 70 },
      exitLabels: { 0: "the site was built", 3: "a link is broken" },
      commands: [build], // build declares exits: { BrokenLink: 3 }
    })

### file: the usage spec (`<program> --usage-spec`), a command's block — normative

Summary: The usage spec gives each command's exit codes as `exit_code` nodes, which usage renders as the entry's Exit Status table, and the long help no longer repeats them as a list.

before:

    cmd build help="Build the site" long_help="Builds every page into out/.\n\nExit codes:\n\n- `0` the site was built\n- `3` a link is broken" {
        flag --json help="Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines"
        flag --json-schema help="Print this command's contracts as JSON Schema, and run nothing"
    }

after:

    cmd build help="Build the site" long_help="Builds every page into out/." {
        flag --json help="Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines"
        flag --json-schema help="Print this command's contracts as JSON Schema, and run nothing"
        exit_code 0 "the site was built"
        exit_code 3 "a link is broken"
    }

### file: the usage spec (`<program> --usage-spec`), the root — normative

Summary: Every program's usage spec gives its refused and defect codes as root `exit_code` nodes, which usage renders as the reference's Exit Status section.

before:

    version "1.0.0"
    after_long_help "Exit codes:\n  2  refused: an unknown command, an undeclared argument or option, an input that does not decode\n  70  defect: what no command declared, a bug"
    flag --usage-spec hide=#true

after:

    version "1.0.0"
    exit_code 2 "refused: an unknown command, an undeclared argument or option, an input that does not decode"
    exit_code 70 "defect: what no command declared, a bug"
    flag --usage-spec hide=#true

### cli: <program> <command> --help — normative

Summary: Every command's help at the terminal ends with its Exit codes: block, written as before.

before:

    $ site build --help
    ...
    Exit codes:
      0  the site was built
      3  a link is broken

after:

    $ site build --help
    ...
    Exit codes:
      0  the site was built
      3  a link is broken

### file: the reference generated by `usage generate md` — indicative

Summary: The generated reference shows a command's exit codes once, as its Exit Status table, and shows the program's own codes in a table at the top.

before:

    ## `site build`

    Builds every page into out/.

    Exit codes:

    - `0` the site was built
    - `3` a link is broken

after:

    ## `site build`

    Builds every page into out/.

    ### Exit Status

    | Code | Meaning |
    | ---- | ------- |
    | 2 | refused: an unknown command, an undeclared argument or option, an input that does not decode |
    | 70 | defect: what no command declared, a bug |
    | 0 | the site was built |
    | 3 | a link is broken |

## 7. Non-goals

- The text of a manual entry (`manual-entry`): only the list that follows it in `help_md` changes.
- The variables a command reads, which are already written as `env` nodes.
- How usage renders the nodes: the order of the root codes it copies into each command's table, and the man page's handling of a command's own codes, belong to usage.
- Which codes a command declares: `declaredCodes` stays as it is.
- Labelling the program's `refused` and `defect` codes through `exitLabels`: their meanings stay the library's sentences.
- Exit codes on a group: a group declares none.
- `usageSpec` refusing what the runner refuses (a separate roadmap item).

## 8. Acceptance criteria

### A program without its labels does not type-check

Given a command with `exits: { BrokenLink: 3 }`, in one program that declares no `exitLabels`, one whose `exitLabels` lacks 0 and one whose `exitLabels` lacks 3, when each `defineProgram` call is type-checked, then each is a type error, and the same program with labels for 0 and 3 type-checks. (refs §5.1)

### A bypassed type still stops the program

Given a program built past the types, once with no `exitLabels` and once with no label for a code a command declares, when any of its commands is called, then it exits with the program's `defect` code, names the command and the unlabelled code on stderr, and runs nothing. (refs §5.2)

### A command writes its codes as nodes

Given a program with `exitLabels: { 0: "the site was built", 3: "a link is broken" }` and a command `build` with `exits: { BrokenLink: 3 }`, when `<program> --usage-spec` runs, then it exits 0, and `build`'s block holds `exit_code 0 "the site was built"` then `exit_code 3 "a link is broken"`, and no other `exit_code` node. (refs §5.3)

### Exits and verdicts, ascending, each once

Given a program whose command declares two exits that share code 5 and a verdict code 4, when `<program> --usage-spec` runs, then the command's block holds exactly `exit_code 0 …`, `exit_code 4 …` and `exit_code 5 …`, in that order, each once. (refs §5.3)

### A label is a KDL string

Given a program whose label for 0 contains a double quote, a backslash and a newline, when `<program> --usage-spec` runs, then the command's `exit_code 0` node carries the label escaped as the spec escapes its other strings (`\"`, `\\`, `\n`). (refs §5.3)

### Groups and the help tree carry no nodes

Given a program with `helpCommand: true`, a group `site` holding `build`, and `build` declaring a topic, when `<program> --usage-spec` runs, then the `site` block's own children and the `cmd help` tree hold no `exit_code` node, while `build`'s block does. (refs §5.4)

### The list leaves long_help and help_md

Given a program whose command `build` has help "Builds the site.", manual entry "Writes the site." and topic `links` ("Every link is followed."), when `<program> --usage-spec` runs, then `build`'s line carries `long_help="Builds the site.\n\n### links\n\nEvery link is followed."` and `help_md="Writes the site.\n\n### links\n\nEvery link is followed."`, and neither contains `Exit codes:`. (refs §5.5)

### A command with nothing after its help gets no long_help

Given a program whose command has a summary but no help, no manual entry and no topic, when `<program> --usage-spec` runs, then the command's line carries `help="<summary>"` and no `long_help` or `help_md` property. (refs §5.5)

### The program's codes at the root

Given a program with `exits: { refused: 2, defect: 70 }`, when `<program> --usage-spec` runs, then the root holds `exit_code 2 "refused: an unknown command, an undeclared argument or option, an input that does not decode"` followed by `exit_code 70 "defect: what no command declared, a bug"`, both before the first `cmd` line. (refs §5.6)

### No exits text at the root

Given any program, when `<program> --usage-spec` runs, then no root line starts with `after_long_help` and lists the program's codes. (refs §5.7)

### --help keeps its block

Given a program with `exitLabels: { 0: "the site was built", 3: "a link is broken" }` and a command `build` with `exits: { BrokenLink: 3 }`, when `<program> build --help` runs, then it exits 0, and its help contains `Exit codes:\n  0  the site was built\n  3  a link is broken`, as it did before the change. (refs §5.8)

### Help and spec list the same codes

Given a program with several commands that declare different exits and verdicts, when each command's `--help` and the program's `--usage-spec` run, then for each command, the pairs (code, label) read from its `exit_code` nodes equal, in order, the pairs read from its Exit codes: block. (refs §5.9)

## 9. Open questions

None.

## 9b. Arbitrated questions

### q-long-help — Once the nodes carry a command's codes, does the Exit codes: list leave the command's texts?

- drop — The list leaves both `long_help` and `help_md` — abandons: The man page's per-command codes: usage 7.5.0 writes a command's codes there only as its text has them, so a command's own codes vanish from the man page.
- keep-both — The list stays in `long_help` and `help_md`, next to the nodes — abandons: A reference that states each code once: every Markdown entry shows the list, then the table.
- keep-long-help — The list leaves `help_md` and stays in `long_help` — abandons: One rule for every command: an entry without a manual entry still shows its codes twice in the Markdown reference, and one with a manual entry shows them once.

Recommendation: drop — The brief's purpose is to have the codes as data instead of prose. Keeping the list in either text puts the codes back as prose and shows them twice in the reference the README points readers to. The man page loss is a gap in usage's renderer, not in the spec. The terminal keeps the codes in `--help`, and the man page keeps the program's codes through the root's EXIT STATUS section.

Decision: drop — by operator (Rémy Loubradou), 2026-12-14
Why: Correction to this option's stated loss: usage 7.5.0 does write a command's exit_code nodes in the man page, as an `Exit status:` list under the command (checked again on 2026-12-14, with no `Exit codes:` text in the command). Dropping the list loses nothing, in the Markdown reference or in the man page. Advocate: The strongest case for keep-both: a tool that reads only `long_help` keeps seeing the codes without learning the `exit_code` node. Principles: S1, S4. Reversibility: cheap. Revised: none.

### q-unlabelled — Does a program that labels no code still get exit_code nodes under its commands, and with what meaning?

- none — No command nodes, matching the help, which has no Exit codes: block without labels — abandons: The codes as data for a program that never labelled them: its spec says nothing of what its commands answer beyond the program's codes.
- tag-names — Nodes whose meaning is the exit's tag name (`Unknown`), and an empty meaning for 0 and the verdicts — abandons: Meanings written for a reader: a tag is a name in code, and the spec would state codes that the program's `--help` does not.
- bare — Nodes with an empty meaning — abandons: A readable table: the Meaning column is blank for every code, and the codes still disagree with `--help`.

Recommendation: none — Settled point 2 makes `exitCodesOf` the one source, and it gives nothing without labels. Writing nodes anyway means inventing meanings the program never wrote. A program that wants its codes in the reference labels them, which costs one record.

Decision: other — by operator (Rémy Loubradou), 2026-12-14
Why: Labels become required: defineProgram's signature asks for a label for 0 and for every code its commands declare, checked by the type checker (the run-time stop stays for code that bypasses the types). Every program then has its labels, and a program without them no longer exists, so every command gets its exit_code nodes. The package is not published yet, so no dependent breaks; phax already labels its codes. Also: usage 7.5.0 refuses an exit_code node with an empty description, so the bare option was not possible. Advocate: The strongest case for none: labels stay optional, so a small program declares its commands without writing a record it may never read, and the spec invents no meaning for it. Principles: S2, C3, C4. Reversibility: cheap. Revised: productGoal, terminology, requirements, surface, nonGoals, acceptanceCriteria, planningNote, docsPage.

### q-program-codes — Where are the program's `refused` and `defect` codes written: once at the root, under each command, or left as the root's text?

- root-nodes — Two root `exit_code` nodes in place of the root's `after_long_help` text — abandons: Sorted per-command tables in the Markdown reference: usage copies the root codes in front of each command's own codes (2, 70, 0, 3), and a command that maps an error to the refused code shows 2 twice, with two meanings.
- per-command — Two more `exit_code` nodes in every command's block — abandons: Agreement between the help and the spec: the codes no longer come from `exitCodesOf` alone, and the `--help` block does not list them.
- keep-text — The root keeps its `after_long_help` text, with no root nodes — abandons: The program's codes as data: JSON readers get no root `exit_codes`, and the man page gets no EXIT STATUS section.

Recommendation: root-nodes — Any command can answer `refused` and `defect`, and usage's root `exit_code` models exactly that: JSON keeps them separate from each command's codes, and the man page gains an EXIT STATUS section. The cost is how usage orders and repeats them in the Markdown tables. That is cosmetic and belongs to usage, whereas the other two options break settled point 2 or the purpose of the brief.

Decision: root-nodes — by operator (Rémy Loubradou), 2026-12-14
Why: Follow usage's API, which has both levels: the program's codes (refused, defect), which any command can answer, as exit_code nodes at the root; each command's own codes as exit_code nodes under it. Keeping the root's text would hide them: usage 7.5.0's Markdown reference does not render the root's after_long_help. Advocate: The strongest case for per-command: each command's block states every code it can answer, in one sorted table, without relying on how usage merges the root's codes. Principles: S1, S4. Reversibility: cheap. Revised: none.

## 10. Implementation-planning note

Settled:

- `--help` keeps its Exit codes: block byte for byte.
- A command's codes and labels come from `exitCodesOf`, for both the nodes and the help's block.
- The node shape is the one usage 7.5.0 reads: `exit_code <code> "<meaning>"`, with the code as a bare integer and the meaning as a quoted KDL string.
- `exitLabels` is required by `defineProgram`'s signature, and the runner's stop for a missing label stays for code that bypasses the types.
- The list leaves `long_help` and `help_md`, and the program's codes are root nodes.

Left open:

- Where the `exit_code` nodes sit among a command's children (after its arguments is the sketch) and where the root nodes sit before the first command (where `after_long_help` stood is the sketch).
- The ids of the new conformance cases (for example `usage.command-exit-codes` and `usage.program-exit-codes`).
- How the type checker is made to require the labels, and how the type errors are tested.

Constraints:

- The package is unreleased (`first-release` follows this item), so the conformance cases `usage.program-exits` and `usage.manual-entry`, which assert the root's text and the list in `long_help`/`help_md`, may be amended rather than kept. After the change, no case may assert the old list or text, and no case may expect a program without labels to run.
- Every program in the repository, the README's `hello` example included, declares its `exitLabels`.
- The README's "A command's texts" paragraph, which says the reference follows the manual entry with the exit codes and then the topics, is rewritten in the same change.
- The roadmap item `exit-codes-in-the-spec` is ticked in the same change.
- `pnpm check:full` passes with no baseline entry added.

## 11. Docs page

Page: README.md, section "A command's texts"

Reader: A program author who generates the reference with `usage generate md` and wants to know where each command's exit codes appear.

Example: The reference opens `site build` with the manual entry, then its topics. The codes the program labels in `exitLabels`, which every program declares, appear as the entry's Exit Status table, after the program's own `refused` and `defect` codes, which usage lists first. `site build --help` still ends with its `Exit codes:` block.

## 12. Decision log

- 2026-12-14 q-long-help decided drop — operator (Rémy Loubradou)
- 2026-12-14 q-unlabelled decided other — operator (Rémy Loubradou) — revised 8 sections
- 2026-12-14 q-program-codes decided root-nodes — operator (Rémy Loubradou)

## Source spec acceptance criteria (docs/specs/2612141742-exit-codes-in-the-spec.md, ids from its JSON sidecar)

- `ac-labels-type-checked` — A program without its labels does not type-check
- `ac-missing-label-stops` — A bypassed type still stops the program
- `ac-command-nodes` — A command writes its codes as nodes
- `ac-codes-once-ascending` — Exits and verdicts, ascending, each once
- `ac-label-quoted` — A label is a KDL string
- `ac-groups-and-help-tree` — Groups and the help tree carry no nodes
- `ac-texts-without-list` — The list leaves long_help and help_md
- `ac-no-tail-no-long-help` — A command with nothing after its help gets no long_help
- `ac-root-nodes` — The program's codes at the root
- `ac-no-root-text` — No exits text at the root
- `ac-help-unchanged` — --help keeps its block
- `ac-help-and-spec-agree` — Help and spec list the same codes

## Brief

`exit-codes-in-the-spec`: the exit codes a command declares are written in the usage spec as `exit_code` nodes, which
usage renders as the entry's Exit Status table, instead of a Markdown list inside the long help.

## Why

A program that labels its codes (`exitLabels`) gets an `Exit codes:` block at the end of each command's `--help`,
and the same codes as a Markdown list at the end of the command's `long_help` in the spec. usage has a node for this:
`exit_code <code> "<meaning>"` under a command. Its Markdown generator renders the nodes as an Exit Status table in
the entry, as a manual page has one, and its JSON gives them to tools as `exit_codes`. Written as nodes, the codes
are data a reader of the spec can use, not prose inside a text.

## What exists (read it; do not restate it)

- **The codes and their labels:** `declaredCodes` and `exitCodesOf` in [`src/internal/shapes.ts`](../../src/internal/shapes.ts):
  0, then every code of the command's `exits` and `verdicts`, each with the program's label.
- **The help:** the `Exit codes:` block of [`src/adapters/commander.ts`](../../src/adapters/commander.ts)
  (`exitCodesBlock`).
- **The spec:** the Markdown list `exitCodesText` adds to the long help in
  [`src/internal/usage.ts`](../../src/internal/usage.ts).
- **usage:** 7.5.0 reads `exit_code 0 "the site was built"` under a command, two arguments, and renders a
  `### Exit Status` table with a Code and a Meaning column.
- **What usage 7.5.0 does with them** (checked on 2026-12-14 with `usage generate md`, `manpage` and `json` on a
  sample spec):
  - A command whose text carries the `Exit codes:` list and which has `exit_code` nodes shows its codes twice in the
    reference: the list in the entry's text, then the table.
  - `exit_code` nodes at the root of the spec give the reference an `## Exit Status` table of its own, and usage
    copies them into every command's table, before the command's own codes and without sorting them: a command
    with 0 and 3 under a root with 2 and 70 shows 2, 70, 0, 3. `usage generate json` keeps them apart: the root's
    `exit_codes` and each command's.
  - The man page writes the root's codes as an `EXIT STATUS` section, and under each command an `Exit status:`
    list from its nodes, the root's codes first, as in the Markdown tables (checked again on 2026-12-14: the codes
    of a command with no `Exit codes:` text are there).
- **Since `manual-entry`** (merged on 2026-12-14), the `Exit codes:` list is in two properties of a command's node:
  its `long_help`, and its `help_md` when it declares a manual entry, after the entry and before the topics, both
  built from one source.

## Settled (do not reopen)

1. **`--help` keeps its block.** A person at the terminal reads the codes there; only the spec changes.
2. **One source.** The nodes, the help's block and any other place read the codes from `exitCodesOf`.

## Open questions

- **The long help:** whether the list leaves it once the nodes carry the codes, or stays for tools that read only
  `long_help`.
- **A program that labels no code:** whether its commands still get nodes, and what their meaning would be.
- **The program's own codes:** `refused` and `defect`, which every command can answer, written under each command or
  once at the root.

## Out of scope

- The manual entry's text (`manual-entry`).
- The variables a command reads: already written as `env` nodes.
