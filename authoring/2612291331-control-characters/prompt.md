# Contract

# phax planning contract

Use this skill when you are asked to write or review a `plan.md` that
`phax run` will extract and `phax plans lint` will check.

This skill is phax's **contract** for a plan: the rules phax enforces, whatever else you
follow. How to plan well is the **doctrine**.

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

A security loss is anything that lets an agent, or a process it starts, do more than it could
before; a config key naming a command is one such file. In a plan, such a question is one of
the plan's open questions, with its options and a recommendation, even when you would recommend
the loss: it never appears among the technical arbitrations as a loss accepted. Headless, it
goes in `preamble.openQuestions`, never in `preamble.technicalArbitrations`, and approval then
waits for the operator's decision. In the option's `abandons`, say what an agent could do with
the loss, not only which mechanism changes. For example: "the session can edit
`phax.local.json` and then run any command through the granted one", not "the granted command
is not sandboxed".

## Run title and short name

A plan's title is the run title, and the extraction derives both run-level fields from it:

- `run.title` — the title verbatim.
- `run.shortName` — the same text slugified (lowercase, hyphen-separated). The
  short name is the run's identity: it names the run folder and the Git branch
  (`phax/<shortName>`).

## What a plan holds

A plan has a title, a preamble, then its phases, in this order. The preamble holds:

- **Summary** — the prose under the title.
- **Gate profile** — the one gate profile of `phax.json` that verifies the whole run (see
  [Gate profile declaration](#gate-profile-declaration)).
- **Required commands** — the commands the run needs the agent to be able to run, then a note
  (see [Required commands declaration](#required-commands-declaration)).
- **Technical arbitrations** — each arbitration the plan settled, in one or two lines: the
  decision and the loss knowingly accepted. None when the plan required no arbitration.
- **Open questions** — each arbitration the plan cannot settle (see
  [Questions and arbitrations](#questions-and-arbitrations)).

Each phase holds:

- its **id**, `phase-NN` with `NN` zero-padded to two digits, numbered from `phase-01` without
  gaps; its **title**; and its **anchor**, `phase-NN-<slug>`, whose slug uses only lowercase
  letters and hyphens;
- its **model** and **effort**, and an **assignment reason** only when it departs from its
  assignment (see [Assignment bounds](#assignment-bounds));
- its **mode**: interactive only on a phase meant for a person's review, headless on every
  other (see [Interactive phases](#interactive-phases));
- its **acceptance** role, or none (see [Acceptance phases](#acceptance-phases));
- **Objective** — one short paragraph: the user- or system-visible capability this phase adds.
- **Detailed instructions** — what to implement, in enough detail for the chosen model and
  effort to succeed.
- **Planned files to create**, **Planned files to edit** and **Optional files that may be
  edited** — required, even when empty (see
  [Planned files](#end-of-phase-file-reconciliation)).
- **Boundary contracts** — the consumer/producer contracts this phase crosses; none for a
  phase that crosses no boundary.
- **Test strategy** — its test lines (see [Test strategy](#test-strategy)).
- **Implementation order** — the recommended order of the phase's work.
- **Excluded scope** — what is explicitly not in this phase.
- **Verification** — what proves this phase beyond the declared gate profile; never the
  profile's name.
- **Expected handoff content** — what the executing agent must record in its handoff,
  including an explanation for any file-plan deviation phax flags.
- **Commit subject** and **Commit body** — a single-line subject and a body explaining the
  change. phax commits the phase with them.

## Planned files and end-of-phase reconciliation {#end-of-phase-file-reconciliation}

Each phase declares the files it expects to touch. After a phase commits, phax compares the
files it actually changed (`git diff --name-status HEAD^ HEAD` in the phase worktree) against
the phase's `plannedFilesToCreate`, `plannedFilesToEdit`, and `optionalFilesToEdit`, and
writes a reconciliation report into the phase folder. phax computes this
deterministically — the agent does not author it. Touching a file from the
optional list is never flagged. Anything else that diverges — a planned file left
untouched, or an unplanned file created or edited — is a deviation the executing
agent must explain in `phase-handoff.md`.

- List every file you expect the phase to create or edit.
- The optional list holds the files that may need a touch depending on
  implementation details (test factories, barrel/`index` files, route tables).
- Tests are files — list them in the create/edit sections too.
- Do not list files you only read. Reconciliation is about writes.
- `phax plans lint` walks the create and edit lists in phase order against the working tree:
  a file to create does not exist before its phase, and a file to edit exists or an earlier
  phase creates it.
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
- **Each acceptance test file is one of its phase's planned files** to create or edit: the
  acceptance test files are a subset of the acceptance phase's planned files. The phase may
  plan stubs that are not acceptance test files.
- **The acceptance phase marks its tests.** Every test it adds or modifies carries the test
  runner's expected-failure marker, so the test command stays green; it may delete tests.
- **The passing phase** (the next phase, or the one named) removes the markers and writes
  the code. Removing the markers is its only change to the acceptance test files.
- **No phase in between** plans an acceptance test file, an interactive phase may sit in between and
  never takes an acceptance role, and one phase passes one acceptance phase.
- **Acceptance tests are frozen once committed.** The passing phase cannot adjust one it
  disagrees with; the run pauses instead.

## Interactive phases

An interactive phase stops the run after the phase so a person can review the work and
correct the pattern before later phases repeat it. `phax run` sets the phase up, runs one
read-only first turn, then stops in `awaiting_review` (exit 13); `phax resume` closes the stop
with the gate and a commit of the person's correction.

- **It plans no file to create or edit.** Its optional files name what the person may touch.
  Lint reports a planned file to create or edit as an error.
- **Placement.** It is never the first phase (no earlier phase has set a pattern), never the
  last (the final phase is already kept open for review), and never directly follows another
  interactive phase.
- **Bounds.** It is held to the assignment bounds through its optional files, like any phase.
- **Acceptance tests.** It may sit inside an acceptance pair, where a person reviews the acceptance tests before
  they are passed and phax judges them again, and it never takes an acceptance role.
- **The operator may hold any other phase** at run time with `phax run --hold`.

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
  network, a real provider or service).
- **Technique — how inputs are chosen.** `example` (hand-picked cases), `boundary` (equivalence partitions and boundary values: the empty case, each limit, just outside it; not the code review's `boundary` lens), `table` (every case
  of a finite domain, such as every state × transition), `property` (generated inputs
  against an invariant: round-trip, idempotence, an invariant that must always hold),
  `metamorphic` (two runs whose outputs must relate: the same result with an irrelevant
  section added, reordered, or reformatted), `stateful` (generated command sequences against
  a model), `fuzz` (arbitrary or malformed input at a boundary), `contract` (one suite run
  against both a fake and the real adapter), `smoke` (the real entry, end to end).
- **Oracle — what judges the result.** An expected value, an invariant, a reference table or
  model, a relation between two runs, a typed refusal.
- **Where — which loop owns the test.** `acceptance`: written in an acceptance phase and frozen until
  its passing phase (the acceptance loop, see [Acceptance phases](#acceptance-phases)). `in-phase`:
  written with the code in the same phase, free to change while the phase runs (the inner,
  test-driven loop). An acceptance phase lists its acceptance lines; its passing phase lists only
  its own in-phase lines. Without an `acceptance` provider every line is `in-phase`.
  `acceptance` names a test's purpose, checking a specified acceptance criterion, not its
  size: an acceptance test may be `small`.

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

- **A line in the `acceptance` loop sits only on an acceptance phase**, and an acceptance
  phase has at least one. A criterion the line names is one the source spec has.
- **A criterion id is never `acceptance`, `in-phase` (the test-line loop words)
  or the retired `oracle`**: the test line names the criterion in the same position, and
  `phax plans lint`, extraction and the plan-document schema refuse such an id.
- **Every acceptance criterion the phase serves appears on at least one line**, in the
  `acceptance` or the `in-phase` loop.

## Questions and arbitrations

A plan settles the technical arbitrations it can, and records each with the decision and the
loss knowingly accepted. A phase's model and effort are not an arbitration: a departure from
its assignment is stated in its assignment reason, never among the arbitrations.

- **An arbitration you cannot settle stays an open question**, in the same shape as a spec's:
  an id, the question, two or more options, each with an id, a label and what choosing it
  abandons (the strongest thing it gives up), and a recommendation naming one option id, with
  its rationale. The operator answers the open questions before the plan is approved.
- **`other` is a reserved option id**, implicit on every question: never list an option with
  the id `other`, and never recommend it. A decision may choose it.

## Model catalog

Each entry below is a versioned model id from the provider catalog with its effort set and status. Plan phases reference concrete model ids (e.g. `claude-sonnet-4-6`); phax resolves them natively when the execution provider serves the same family, or translates through the Claude-hub equivalence table otherwise. The catalog is the source of truth — the run-start preflight rejects any phase whose id or effort is not listed here.

<!-- BEGIN generated: model-catalog -->
| ID | Family | Status | Efforts |
| --- | --- | --- | --- |
| `claude-haiku-5-5` | `claude-haiku` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-haiku-4-5-20251001` | `claude-haiku` | active | `none` |
| `claude-sonnet-5-6` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-sonnet-5-5` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-sonnet-5` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-sonnet-4-6` | `claude-sonnet` | active | `low` \| `medium` \| `high` \| `max` |
| `claude-opus-5-6` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-opus-5-5` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-opus-5` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-opus-4-8` | `claude-opus` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-fable-5-2` | `claude-fable` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-fable-5-1` | `claude-fable` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `claude-fable-5` | `claude-fable` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultracode` |
| `mistral-5-0-flash` | `mistral-flash` | active | `low` \| `high` \| `max` |
| `mistral-5-0-nano` | `mistral-nano` | by-name | `low` \| `high` \| `max` |
| `mistral-large-4-0` | `mistral-large` | by-name | `low` \| `medium` \| `high` |
| `mistral-medium-3.5` | `mistral-medium` | deprecated | `off` \| `high` |
| `gpt-6.3-astra` | `openai-gpt` | active | `low` \| `medium` \| `high` \| `xhigh` \| `max` \| `ultra` |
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

A plan that changes the catalog itself must name only models already in the shipped catalog:
the run-start preflight uses the running binary's catalog, not the one the plan adds.

## Assignment bounds

- Read the assignment bounds before assigning: `phax architecture` prints them after the parts, also when it exits 1 with its no-provider line. A bound names the files it covers (an architecture part, or globs), one model and an effort range.
- The first bound that matches any file the phase plans to create, edit or optionally edit governs it. With no match, phax's default assignment stands in: the default model and effort of its phase model policy.
- A phase conforms when it takes the governing bound's model at an effort inside the bound's range; with no governing bound, when it takes the default's model and effort exactly.
- A conforming phase has `assignmentReason: null` and no `**Assignment reason:**` line. A phase outside its governing bound says why: its `assignmentReason` (headless), or an `**Assignment reason:**` line under its model and effort (by hand). So does a phase that departs from the default.
- `phax plans lint` and the run's start preflight fail an unstated departure from a bound. An unstated departure from the default is a warning. A conforming phase that carries a reason is a defect.

## Gate profile declaration

Every plan declares, before its first phase, exactly one gate profile of `phax.json` that
verifies its whole run, in a `## Gate profile` section holding the id as a code span
(`run.gateProfile` in a plan document).

- `phax plans lint` and `phax run` refuse a missing, doubled or undefined declaration. Read
  `gateProfiles` in `phax.json` and choose one of the ids it defines.
- `phax resume` keeps the profile the run started with.
- A phase cannot have a profile of its own.
- The headless authoring prompt lists the defined profiles.

## Required commands declaration

Every plan lists the shell commands it needs the agent to be able to run, in a top-level
`## Required commands` section before the first phase heading (`run.requiredCommands` in a plan
document). The preflight check in `phax run` fails the run early — before any agent spawns —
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

### Required PHAX security configuration changes

When the plan declares new required commands, the plan tells the developer to add them to
`security.agentCommands` in `phax.json` before running: without that configuration the
preflight check fails before any agent spawns. A plan document says so in its
`requiredCommandsNote`.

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
- **Accurate file lists.** The planned-file sections must match what the phase
  actually touches; they are reconciled against git at the end of the phase.
- **A phase reads its own section.** A phase's prompt carries the plan
  preamble, its own section, an outline of every phase (id, title, planned files
  to create and edit) and its phase definition; the full plan is at
  `.phax-context/plan.md` in the worktree. So:
  - put cross-phase decisions in the preamble, such as the technical arbitrations;
  - make each section self-contained, with no bare "as in phase-02";
  - rely on the planned file lists to show other phases' footprint;
  - give every phase its id, title and anchor, numbered without gaps.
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

## Headless authoring

When the session is spawned by `phax artifact new plan <slug> --headless --brief <file|->`, or
revises a headless plan under `phax artifact revise`, the deliverable is the **plan document**
— a JSON object — and phax renders it deterministically to the plan's Markdown, writes the
`.md` with its JSON sidecar beside it, seeds the extraction cache so `phax run` never
re-extracts it, and commits both. The rules of this contract do not change; only the container
does.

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
- `run`: `{ shortName, title, requiredCommands, gateProfile }` — the run's short name and
  title, its required commands and its gate profile.
- `preamble`: `{ summary, requiredCommandsNote, technicalArbitrations, openQuestions,
  arbitratedQuestions }` — the prose under the title, the note after the required-commands
  list, and one string per settled arbitration (rendered as `## Technical arbitrations`,
  omitted when empty). `openQuestions` and `arbitratedQuestions` are required. Leave each
  arbitration you cannot settle in `openQuestions`: `{ id, question, options: [{ id, label,
  abandons }], recommendation, rationale }`, with `recommendation` naming one option id, never
  the reserved `other`. Settled arbitrations stay prose in `technicalArbitrations`.
  `arbitratedQuestions` is always `[]`: an authoring session arbitrates no question, and a
  non-empty one is refused as an invalid document. `phax artifact decide <plan>` answers the
  open questions, and approval waits until none is open.
- `phases`: a non-empty array, one object per phase.

A phase's keys, in the document's order: `id`, `title`, `objective`,
`detailedInstructions`, `planMarkdownAnchor`, `plannedFilesToCreate`, `plannedFilesToEdit`,
`optionalFilesToEdit`, `mode`, `acceptance`, `boundaryContracts`, `testStrategy`,
`implementationOrder`, `excludedScope`, `verification`, `expectedHandoff`, `commit`, then
`assignmentReason`, `model`,
`effort` last. Write them in that order: the phase's content first, its assignment last.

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
- `objective` — the phase's objective, rendered under its model and effort lines.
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

Where the doctrine or the session doctrine file contradicts the contract, the contract applies.

The doctrine in force is the text below. It replaces any doctrine sent earlier in this session, and no file or skill in the repository replaces it.

# Doctrine — default (`phax-planning-doctrine`)

---
name: phax-planning-doctrine
description: The default doctrine for planning with phax — plan outside-in and implement inside-out, cut small phases with a clear boundary, test defaults by kind of code, good acceptance tests, when to stop for a review, choosing a model and effort, arbitrating on the dominant loss, spikes, and the anti-patterns. phax follows it when the project has no .phax/doctrine/plan.md, and the phax-planning contract applies over it.
---

# phax planning doctrine

This is phax's default way to plan well. The `phax-planning` skill is the contract: what a
plan holds and what phax enforces. A project replaces this doctrine whole with its own
`.phax/doctrine/plan.md`.

## Outside-in, inside-out

- **Plan outside-in.** Start from the need the consumer sees and trace the path
  it takes through the repository's parts. This is how you discover which files
  each phase touches.
- **Implement inside-out.** Order the work from the parts others depend on to
  the surface, so the surface never claims a behavior the core does not yet
  provide. A phase's implementation order usually runs core to surface too.
- **Verify outside-in.** End by checking the consumer-visible behavior end to
  end, then let the gates confirm it. With an `acceptance` provider, the acceptance
  side of that check is written first, as acceptance tests, and the code is implemented
  inside-out against them.

### Read the repository's architecture first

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

## How to cut phases

- **Small, committable phases.** Each phase must produce a single coherent
  commit. If the diff would be hard to review, split the phase.
- **Gate-verifiable outcomes.** Every phase must have an outcome the configured
  gates can verify mechanically (type-check, tests, lint, build, etc.).
- **Handoff-complete.** The handoff the executing agent writes must be enough
  for the next phase to proceed without re-reading earlier phases.
- **Comprehensive instructions.** Make sure each phase has enough detail for the
  model and effort you picked to execute it successfully.
- **Accuracy beats optimism in the file lists.** List every file you genuinely expect the
  phase to create or edit: an over-long list produces noise; an under-list produces false
  deviations. Put the "maybe" files in the optional list.
- **Name the run and the plan briefly.** Keep the plan's title short and descriptive — a long
  title becomes a long branch slug. Refer to a plan by its slug in prose, commits and pull
  requests, never by its stamp.
- **Write the commit subject as a conventional commit**, precise enough to read in the git log.

### A good phase boundary

- One clear outcome per phase (a file, a feature, a set of tests).
- Gates from `phax.json` must be able to verify the outcome mechanically.
- Phases that share state (e.g., a port defined in phase N used in phase N+1)
  must name the exact module path in the handoff expectations.

### Describing a boundary

When a phase crosses a boundary of the repository's architecture (in the example
architecture: page/cli/surface → view-model, view-model → application command,
command → port, …), describe the contract in
consumer/producer terms: who needs something, who provides it, and the stable
shape between them. Be strict on the semantic need, adaptable on the exact
interface shape. Leave it out for a phase that crosses no boundary.

## Test defaults by kind of code

Read the kind from the repository's architecture, then start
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

- **Pick the smallest size that still exercises the guarantee.** Size, not "unit" or
  "integration", decides speed and flakiness.
- **Name the judge.** A test whose oracle you cannot name guarantees nothing.
- **A fake earns its place by a contract suite.** A fake port used by small tests is only as
  true as its agreement with the real adapter; when a phase adds or changes a fake, it adds
  or extends the suite both run.
- **Randomized tests run on a fixed seed in the gate**, and a counterexample a property
  finds becomes an example test that stays.
- **A new technique is a planned dependency.** A technique the project has no library for
  (a property-based testing library, a mutation tool) is not planned silently: adding the
  dependency is a phase of its own, or an arbitration.

## What makes a good acceptance test

An acceptance pair is the acceptance loop, not test-driven development: every acceptance test is written
before the code, in another phase, and frozen once committed. So hold each acceptance test to these rules:

- **It tests the surface the spec shows, through a stable entry**: a use case, a port, a
  decoder, a command, a state transition. Never the code's internal design (helpers, private
  modules, call order): the code does not exist yet, and a frozen test of its internals pauses
  the run on a disagreement that is not one.
- **It traces to an acceptance criterion** of the source spec. Name the criterion id on its
  Test strategy line; a criterion with no acceptance test and no in-phase test is a gap in the plan.
- **What it judges with is frozen with it.** Property generators, model or transition
  tables, fixtures and expected files the acceptance test reads are acceptance test files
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

## When to stop for a review

- **Declare an interactive phase directly after the first phase that sets a pattern at least
  one later phase repeats**, and never by default. A plan with nothing to review declares no
  interactive phase: the operator can hold any other phase at run time, so a plan does not
  declare a stop for a review the operator may or may not want.
- **Say what to review.** Its Detailed instructions name what to review, the pattern at stake
  and the later phases that repeat it.

## Choosing a model and effort

Cut and write every phase first. Choose its model and effort last, from what the written phase asks for. You assign a phase only once it is written.

<!-- BEGIN generated: phase-model-policy -->
- Default: `claude-sonnet-5-6` at `medium`.
- Stronger (a higher effort, or `claude-opus-5-6`): the phase must design something no code in the repository shows yet — a new state machine, an adapter to a system the code does not reach yet, a choice that crosses several parts of the architecture.
- Lighter (`claude-haiku-5-5`): the phase reproduces a pattern the code already holds, and a configured gate checks it.
<!-- END generated: phase-model-policy -->

- The default above is phax's default assignment, which a phase with no governing bound is compared with.
- Any other catalog model only for a stated reason.
- A lighter model needs the detail: see "Comprehensive instructions".

## Arbitrate on what you abandon

Planning is where technical trade-offs get decided — contract shapes, phase
decomposition, which part owns a behavior. The spec
deliberately leaves these open ("what, not how"); do not resolve them silently.

- **Surface real arbitrations as questions.** When two viable approaches differ
  in what they sacrifice, stop and ask the human **before writing the phases** —
  the same clarify gate the spec applies in its §9, applied at the plan layer.
  Bundle the questions in one pass; don't drip them one at a time. An arbitration
  is real when both options would pass the gates; a choice with only one viable
  option is not a question, just make it.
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
- **Record the outcome.** Each resolved arbitration lets the executing agent and the reviewer
  read a phase without re-litigating the choice.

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

## Choosing an allowance

Prefer narrow allowances when you want to constrain the agent precisely.
Prefer broad allowances when you need the agent to run many sub-commands of the
same tool.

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
  asking the human, or recording the decision without the loss accepted. Symmetric
  pros/cons lists are the same smell in disguise.

---

# Headless authoring — output contract

You are authoring the plan `control-characters` in a headless session spawned by `phax artifact new plan --headless`.

- No architecture provider is configured: do not run `phax architecture`; read the architecture from the code and its documentation (README, CLAUDE.md or equivalent).
- No acceptance provider is configured: declare no acceptance phase; every phase's `acceptance` is null.
- Return ONLY a JSON object valid against the plan document JSON Schema below.
- No code fences, no Markdown, no commentary before or after the JSON.
- Write no files: phax renders the Markdown artifact from your JSON, writes it and commits it.
- The JSON object is your final message.
- `other` is a reserved id, implicit on every question: never list an option with the id `other`, and never recommend it.
- Set `sourceSpec` to `docs/specs/2612291119-control-characters.md`.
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

## Source spec (docs/specs/2612291119-control-characters.md)

---
status: Approved
date: 2026-12-29
audience: implementation planning with Claude Code
scope: functional behavior and consumption surface
approved:
  date: 2026-12-29
  baseline: 8e17ca3
---
# Control characters removed from what the runner writes as text

## 1. Context

The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.

On 0.1.0, a command that answers the text `a\u001b[2Kb\u009bc\u202ed\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\u001b` only, and the other three are written raw. The same is true of the JSON printed without `--json`: the answer of a command without `render`, the record of `--out` and the contracts of `--json-schema`.

A command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.

`render` and `notes` turn the answer into text. They are handed the terminal's width and a `color` field, and write their own escape sequences if they want colours. The field is read from stdout alone, although notes go to stderr, so `tool 2> log` run in a terminal says that colours are fine for the log too. The package itself writes no colour. Checked on 2026-12-29, neither holdline nor phax reads the field in a command or writes a colour.

A program hands the runner an `Io`, usually from `processIo`. holdline hands one whose `out` is its `err`, to write its help on stderr.

phax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, documents included, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29, and prints its own crash line without cleaning it.

Ground read:

- `docs/briefs/control-characters.md` — The brief: what 0.1.0 writes (checked 2026-12-28 on the npm version), phax's fix of 2026-12-24, the four settled points and the four open questions.
- `src/internal/runner/run.ts` — Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. Help is written as text even when the call has --json. The answer is encoded with the output contract, then decoded back for `render`, `notes`, `verdicts` and `handsOver`. A document is never encoded, so `notes` beside one receives the value as it is, and its bytes go to stdout as the command gave them, after they are decoded as UTF-8.
- `src/internal/messages.ts` — The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only.
- `src/index.ts` — The contract's entry exports `encodedText` and `messages`, the functions that write that JSON, and the types `Io` and `Terminal`.
- `src/internal/usage.ts` — The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw.
- `src/contracts/command.ts` — Terminal has `columns` and `color`, and `render` and `notes` are handed the same one. Document says its bytes go to stdout as they are, in both modes.
- `src/adapters/process-io.ts` — `color` is true when stdout is a terminal and NO_COLOR is unset (an empty NO_COLOR counts as set). Nothing is read of stderr. Nothing in the package reads `color`.
- `src/commander.entry.ts` — The runner's entry exports `runner`, `processIo` and `HostProcess`, and nothing for an error that reaches a program's main.
- `src/internal/conformance/cases.ts` — The released cases. They hand the suite's in-memory Io a `Terminal`, never an `Io` of their own, and none holds a control character in a text, an answer or a document.
- `README.md` — The page a program author reads. It says nothing of control characters or colours.
- `docs/briefs/adopt-in-phax.md` — phax takes the package byte for byte, and lists any difference in its release notes.

## 2. Problem

A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.

A program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.

Removing every sequence from what `render` returns would also remove the colours that `terminal.color` invites a program to write. In a finished string, the runner cannot tell the author's colour from one that a value brought with it. It can only clean the value before the author's code receives it.

## 3. Product goal

A person can read what any program built on the package shows, and nothing in it drives their terminal. The runner sanitizes completely by default, and the program's author does nothing to get this. The one exception is colours in `render` and `notes`, written with any library the author likes, and it does not extend to the values these two receive, which are cleaned first. Every runner that passes the conformance suite gives the same output.

> The runner sanitizes everything by default, and a colour on the screen comes from the program's own code, never from a value it shows.

## 4. Terminology

- **control character** — A character of the set phax removes at commit 6f20509, by code unit: U+0000 to U+001F except U+0009 (tab) and U+000A (newline); U+007F to U+009F; U+061C, U+200E and U+200F; U+202A to U+202E; U+2066 to U+2069. Carriage return is one of them.
- **cleaned** — With its control characters removed and nothing in their place. The rest of a sequence stays: `\u001b[31m` leaves `[31m`.
- **style sequence** — U+001B, `[`, any number of digits, semicolons and colons, then `m` (SGR), read in the text as the hook returned it. It sets colours and styles, and nothing else.
- **rendered text** — What `render` or `notes` returns.
- **text** — Everything the runner writes on stdout or stderr that is neither its JSON nor a document: help, version, topics, the usage spec, rendered text, progress, refusals, error sentences and defects.
- **the runner's JSON** — What the runner itself writes as JSON, with or without `--json`: a command's answer in its encoded form, the record of `--out`, the contracts of `--json-schema`, and the message lines of stderr.
- **escaped form** — A control character written inside a JSON string so that a parser reads the original: the C0 controls as today, any other as `\u` and four lower-case hexadecimal digits, `\u009b` for U+009B.
- **document** — The bytes a command answers through its `document` hook, written on stdout (`--out -` is stdout), or in a file with `--out <path>`.
- **uncleanable answer** — An answer the runner cannot be sure to have cleaned: a value beside a document or without an output contract, neither of which is encoded (an answer of nothing is not one, since it holds no text); an encoded form with anything else in it than strings, numbers, booleans, null, undefined, arrays and plain objects; or a cleaned form in which two keys collide or which the output contract does not decode.
- **takes colours** — Said of a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set, as today.

## 5. Functional requirements

### 5.1 Text is cleaned whole

The runner SHALL remove every control character from every text but a rendered text, whatever the call's options and wherever the stream leads.

### 5.2 Every other character is kept

The runner SHALL write every other character of a text, newline and tab included, unchanged and in order, with nothing in place of a removed character.

### 5.3 Nothing to turn on or off

The runner SHALL apply the removal to every program, with no declaration, call or option that turns it on or off.

### 5.4 render and notes receive a cleaned answer

The runner SHALL hand `render` and `notes` the answer decoded from its encoded form with the control characters removed from every string and every object key in it, at any depth.

### 5.5 Everything else receives the exact value

The runner SHALL hand every hook other than `render` and `notes`, `run`, `verdicts`, `handsOver` and `texts` among them, its value with any control character still in it.

### 5.6 An uncleanable answer has no colours

IF an answer is uncleanable THEN the runner SHALL hand `render` and `notes` its exact value and write what they return as it does on a stream that does not take colours.

### 5.7 The program's colours reach the terminal

WHILE a stream takes colours, THE runner SHALL keep the style sequences of a rendered text it writes there and remove every other control character, a U+001B that starts no style sequence included.

### 5.8 Elsewhere the same text is plain

WHILE a stream does not take colours, THE runner SHALL remove from a rendered text it writes there each style sequence whole and every other control character.

### 5.9 A note line holds no colour

WHEN the runner writes a `note` line, THE runner SHALL leave out of its text each style sequence whole.

### 5.10 Each hook is told of its own stream

The runner SHALL say in `terminal.color` whether stdout takes colours when it calls `render`, and whether stderr does when it calls `notes`.

### 5.11 Each stream decides for itself

The runner SHALL decide on colours, and on cleaning a document, from what the `Io` says of the very stream it writes to.

### 5.12 processIo reads each stream

`processIo` SHALL say of stdout and of stderr, each read on its own, whether it is a terminal and whether it takes colours.

### 5.13 JSON escapes the characters

The runner SHALL write every control character of its JSON in its escaped form, with or without `--json`.

### 5.14 The exported JSON functions escape too

WHEN a program calls `encodedText` or a function of `messages`, THE package SHALL return the JSON with every control character in its escaped form.

### 5.15 A document on a terminal is cleaned

WHILE stdout is a terminal, THE runner SHALL remove the control characters of a document it writes there, with or without `--json`.

### 5.16 A redirected or piped document is exact

WHILE stdout is not a terminal, THE runner SHALL write a document there with the bytes the command gave, with or without `--json`.

### 5.17 A document in a file is exact

WHEN a command's document is written with `--out <path>`, THE runner SHALL write the document's bytes to the file as the command gave them.

### 5.18 A crash outside the runner is cleaned

WHEN a program hands the package an error that reached its main, THE package SHALL write the error's defect text on stderr with its control characters removed.

### 5.19 The suite holds every runner to it

IF a runner breaks a rule of this spec on text, colours, JSON or documents THEN the conformance suite SHALL report a failed case for that runner.

## 6. Surface

### cli: <program> <command> — normative

Summary: Text a program shows can no longer erase, recolour or reorder what is on your terminal, because the characters a terminal acts on are removed from it.

before:

    # The control characters are shown here as \u escapes.
    $ tool show
    stdout: a\u001b[2Kb\u009bc\u202ed\u007fe

after:

    $ tool show
    stdout: a[2Kbcde

### package: render and notes of a command — normative

Summary: A command can colour its answer and its notes with any library, or with Node's own `styleText`, and the values it receives there are already cleaned.

before:

    // finding.message may hold "\u001b[32mall good", and it reaches the terminal.
    render: (finding) => `blocking: ${finding.message}`,

after:

    import { styleText } from "node:util";

    // finding.message is "[32mall good" here, and still exact in run and in --json.
    render: (finding) => `${styleText("red", "blocking")}: ${finding.message}`,

### cli: <program> <command> (a command that colours its answer) — normative

Summary: You see a program's colours on a terminal, plain text in a pipe or with NO_COLOR, and never a colour that came from a value.

    # On a terminal. U+001B is shown here as \u001b.
    $ tool check
    \u001b[31mblocking\u001b[39m: no tests
    $ tool check | cat
    blocking: no tests
    $ NO_COLOR=1 tool check
    blocking: no tests
    $ tool check --json
    {
      "message": "no tests"
    }

    # The message is now "\u001b[32mall good".
    $ tool check
    \u001b[31mblocking\u001b[39m: [32mall good

### package: terminal.color in notes — normative

Summary: In `notes`, `terminal.color` now speaks of stderr, where the notes are written, and no longer of stdout.

before:

    // tool check 2> log, run in a terminal
    notes: (value, terminal) => String(terminal.color), // true

after:

    // tool check 2> log, run in a terminal
    notes: (value, terminal) => String(terminal.color), // false

### package: Io — indicative

Summary: An `Io` you build yourself says of each output stream whether it is a terminal and whether it takes colours, and `out` can still be `err`.

before:

    interface Io {
      // ...
      readonly terminal: Terminal;
      readonly out: (text: string) => Effect.Effect<void>;
      readonly err: (text: string) => Effect.Effect<void>;
    }

after:

    interface Output {
      readonly write: (text: string) => Effect.Effect<void>;
      readonly isTerminal: boolean;
      readonly color: boolean;
    }

    interface Io {
      // ...
      readonly columns: number;
      readonly out: Output;
      readonly err: Output;
    }

    // Help on stderr, with what is known of stderr:
    const io = processIo(process);
    runner.run(program, { ...io, out: io.err });

### cli: <program> <command> (a JSON answer, message or contract) — normative

Summary: All the JSON a program prints, with or without `--json`, is safe to read in a terminal, and a parser still reads the same value from it.

before:

    # U+009B, U+202E and U+007F are in the output raw, shown here as <U+...>.
    $ tool show --json
    {
      "text": "a\u001b[2Kb<U+009B>c<U+202E>d<U+007F>e"
    }

after:

    $ tool show --json
    {
      "text": "a\u001b[2Kb\u009bc\u202ed\u007fe"
    }

### package: encodedText and messages — normative

Summary: A program that writes JSON with `encodedText` or `messages` gets the control characters escaped, so its JSON is safe to print and parses to the same value.

before:

    messages.note("a\u009bb");
    // {"kind":"note","text":"a<U+009B>b"}     U+009B is raw

after:

    messages.note("a\u009bb");
    // {"kind":"note","text":"a\u009bb"}       U+009B is written as six characters

### cli: <program> <command> (a command that answers a document) — normative

Summary: A document printed on your terminal is cleaned, and it keeps its exact bytes when you redirect it, pipe it or write it with `--out <path>`.

before:

    # The document holds U+009B, shown here as <U+009B>.
    $ tool export
    name: a<U+009B>b

after:

    $ tool export
    name: ab
    $ tool export --json
    name: ab
    $ tool export > doc.txt         # doc.txt holds: name: a<U+009B>b
    $ tool export --out doc.txt     # doc.txt holds: name: a<U+009B>b

### package: writeDefect, from @lbdremy/command-contract/commander — indicative

Summary: A program can report an error that escaped the runner without letting the error's text act on the terminal.

    import { processIo, runner, writeDefect } from "@lbdremy/command-contract/commander";

    try {
      process.exitCode = await Effect.runPromise(runner.run(program, processIo(process)));
    } catch (error) {
      writeDefect(process, error);
      process.exitCode = 70;
    }

    // stderr, for an error whose message is "no\u001b[2K database":
    // defect: no[2K database

### package: conformance(runner) — indicative

Summary: The conformance suite tells you when your own runner lets a control character through or mishandles a colour.

    New case ids, beside the released ones:
      text.control-characters
      json.control-characters
      document.control-characters
      colours.per-stream
      colours.foreign-value

## 7. Non-goals

- Colours in `progress`, `say`, the sentences of declared errors, help, topics, refusals and defects. The command hands one finished string there, and the runner cannot tell which part came from elsewhere, so the text is cleaned whole.
- Stopping a style that the program's own code rebuilds from a cleaned value, such as by decoding base64 in `render` or in the output contract, or takes from elsewhere than its value. Only style sequences pass, so the worst such text can do is style what is shown, which includes hiding it.
- Ending a style that a rendered text leaves open.
- Functions of the package that write colours, and any other way to turn colours on or off, such as a flag or FORCE_COLOR.
- Asking a program to check or clean its values before it shows them.
- The bytes a command writes to files of its own.
- What a program writes to the process itself, without the runner, other than through the crash function.
- What another program does with a piped document: `tool export | cat` shows it as it is.
- Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.
- Releasing the version that holds the change, and moving phax or holdline to it.

## 8. Acceptance criteria

### An answer is cleaned

Given a command whose answer holds `a\u001b[2Kb\u009bc\u202ed\u007fe` and whose render returns it, when it is called without `--json`, with a stdout that takes colours and then one that is not a terminal, then both times stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0. (refs §5.4, §5.2)

### The whole set is removed, and nothing beside it

Given a command that hands `say` every code unit from U+0000 to U+FFFF, surrogates left out, each between two letters, when it is called without `--json`, then the code units missing from stdout are exactly those of the control character definition. (refs §5.1, §5.2)

### Every other text is cleaned whole

Given a program that puts `a\u001b[2Kb\u009bc\u001b[31md\u202e` in turn in a command's help, its summary, a topic, `progress`, `say`, an error's sentence and its `out` and `err` form, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call, when each call is made without `--json` on streams that take colours, the help also with `--help --json`, and `<program> --usage-spec` is called, then neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent. (refs §5.1)

### Only the control character of a sequence goes from other text

Given a command that hands `say` the text `one\r\n\u001b[31mtwo`, when it is called without `--json` on a stdout that takes colours, then stdout is `one\n[31mtwo` and a newline. (refs §5.1, §5.2)

### A command written for 0.1.0 is protected as it is

Given the `greet` command of 0.1.0's README and a command whose render reads `terminal.color`, with no change to their source, when they are type-checked, and `greet` is called with a name that holds `\u001b[2K`, then both type-check, and stdout shows the greeting with `[2K` and without U+001B. (refs §5.3, §5.10)

### The input is cleaned at depth and in keys

Given a command whose answer holds U+009B in a string inside an array of objects and in a key of a record, and whose `render` and `notes` record what they receive, when it is called without `--json`, then both recorded the answer without U+009B in either place and otherwise equal, and the colours they return are kept on streams that take colours. (refs §5.4, §5.7)

### The other hooks read the exact value

Given a command that takes an argument, answers it, exits 4 by a verdict that holds when the value contains U+009B, and records what `run` receives; the same with `handsOver`; and one that fails with an error holding the argument and records what its sentence receives, when each is called without `--json` with an argument that holds U+009B, then every recorded value holds U+009B, and the first two calls exit with the code picked from the exact value. (refs §5.5)

### The program's colour is kept on a terminal

Given a render that returns `\u001b[31mblocking\u001b[39m: ` then the message `no tests`, and one that returns `\u001b[1;38:5:9mx\u001b[m`, when they are called without `--json` on a stdout that takes colours, then stdout is exactly what each returned and a newline. (refs §5.7)

### Elsewhere the colour leaves no residue

Given a command whose render and notes both return `\u001b[31mblocking\u001b[39m: no tests`, when it is called without `--json` on streams that are not terminals, then on terminals that do not take colours, then each stream holds exactly `blocking: no tests` and a newline. (refs §5.8)

### JSON holds no colour

Given a command that hands `\u001b[31mblocking\u001b[39m: no tests` to `render`, `notes`, `progress` and `say`, on streams that take colours, when it is called with `--json`, then stdout holds the encoded answer only, and the `text` of each `note` line parses to `blocking: no tests`. (refs §5.9)

### A value neither adds a colour nor ends one

Given a render that puts the message between `\u001b[31m` and `\u001b[39m`, and an answer whose message is `\u001b[39m\u001b[32mall good`, when the command is called without `--json` on a stdout that takes colours, then stdout is exactly `\u001b[31m[39m[32mall good\u001b[39m` and a newline. (refs §5.4, §5.7)

### Nothing but style sequences passes

Given a render whose own code returns `a\u001b[2Kb\u001b[3Ac\u009b31md\u001b]52;c;eA==\u0007e\u001b\u009b[31mf`, when the command is called without `--json` on a stdout that takes colours, then stdout is exactly `a[2Kb[3Ac31md]52;c;eA==e[31mf` and a newline. (refs §5.7)

### Notes beside a document have no colours

Given a command that answers a document, and whose notes return `\u001b[31mwrote\u001b[39m ` followed by a name from the value, which holds `\u001b[32m` and U+009B, when it is called without `--json` on streams that take colours, then notes received the name exactly as answered, and stderr holds `wrote ` and the name with its style sequence and U+009B gone. (refs §5.6)

### An answer that cannot be cleaned is still written

Given commands whose coloured render shows the answer, where in turn the output contract accepts only strings that hold U+009B, two keys differ by U+009B alone, the encoded form holds a `Uint8Array`, and the value is answered past the types with no output contract, when each is called without `--json` on a stdout that takes colours, then each render received the exact value, stdout holds the text with no control character and no residue of the render's colours, and the call exits 0. (refs §5.6)

### A command that answers nothing keeps its colours

Given a command whose run succeeds with nothing and whose render returns `\u001b[32mdone\u001b[39m`, when it is called without `--json` on a stdout that takes colours, then stdout is exactly that text and a newline. (refs §5.6, §5.7)

### stdout and stderr are decided separately

Given a command whose render and notes each return a coloured text and record `terminal.color`, when it is called with stdout taking colours and stderr not a terminal, then the other way round, then each time only the stream that takes colours holds style sequences, `render` was told of stdout and `notes` of stderr. (refs §5.11, §5.10)

### An Io whose out is its err

Given an `Io` whose stdout is not a terminal and whose stderr takes colours, copied with its `out` set to its `err`, when the program's `--help`, a command with a coloured render and a command that answers a document holding U+009B are called with it, then all of it is written on stderr, the rendered text with its colours and the document cleaned, and stdout is empty. (refs §5.11)

### processIo reads each stream

Given a process whose stdout is a terminal and whose stderr is not, one the other way round, and one where both are terminals with NO_COLOR set to the empty string, when `processIo` reads each, then in the first two only the terminal is said to be one and to take colours, and in the third both are terminals and neither takes colours. (refs §5.12)

### A JSON answer escapes and keeps the value

Given a command whose output is `{ text }` with `a\u001b[2Kb\u009bc\u202ed\u007fe`, once with a render and once without, when the first is called with `--json`, and the second with and without it, then each stdout holds the literal text `a\u001b[2Kb\u009bc\u202ed\u007fe` with each character escaped, holds no raw control character, and parses to the original value. (refs §5.13)

### The record and the contracts escape and keep the value

Given a command that writes a document, whose summary holds U+009B and U+007F, when it is called with `--out` and a path that holds U+009B, then `<program> --json-schema` and `<program> <command> --json-schema` are called, all without `--json`, then no stdout holds a raw control character, the record parses to the path as given, and the contracts parse to the summary as declared. (refs §5.13)

### JSON message lines escape and keep the value

Given calls that write a `note` (from `progress`), a `written`, an `error`, a `refused` and a `defect` line whose texts hold U+009B, U+202E and U+007F, when each is made with `--json`, then stderr holds no raw control character, and each line parses to an object that holds the original characters. (refs §5.13)

### The exported functions escape

Given a value whose strings hold U+009B, U+202E and U+007F, when a program calls `encodedText` and each function of `messages` with it, then each result holds no raw control character, and parses to the original strings. (refs §5.14)

### JSON without these characters does not change

Given a command whose answer holds no control character, when it is called with `--json`, then stdout is byte for byte what 0.1.0 writes. (refs §5.13)

### A document on a terminal is cleaned

Given a command that answers a document holding `a\u009bb\r\n`, once as a string and once as UTF-8 bytes, and an `Io` whose stdout is a terminal, when it is called with no `--out` and with `--out -`, each without and with `--json`, then stdout holds the document with `ab\n` in its place, and no newline is added. (refs §5.15)

### A redirected document is exact

Given the same command, and an `Io` whose stdout is not a terminal, when the same four calls are made, then stdout equals the document as the command gave it, U+009B and the carriage return included. (refs §5.16)

### A document in a file is exact

Given the same command, when it is called with `--out doc.txt`, without and with `--json`, with stdout a terminal and then not, then the file holds the document's bytes as given, and the record's digest is the digest of those bytes. (refs §5.17)

### A crash line is cleaned

Given an error whose message is `no\u001b[2K database\u202e`, when a program hands it to `writeDefect` with its process, then stderr starts with `defect: ` and ends with a newline, holds `no[2K database` and no control character, and stdout is empty. (refs §5.18)

### The package's runner passes the suite

Given the runner of `@lbdremy/command-contract/commander`, when `conformance(runner)` runs, then every case holds, the new ones included. (refs §5.19)

### A faulty runner fails the suite

Given runners that each have one fault: control characters left in text, left raw in JSON, or replaced by a visible mark; an exact value handed to `render`, or a cleaned one to a verdict; a cursor movement let through from a render; colours decided for stderr from stdout; a document cleaned when stdout is not a terminal, or left as it is on one, when `conformance(runner)` runs on each, then each report holds a failed case among the new ones. (refs §5.19)

## 9. Open questions

None.

## 9b. Arbitrated questions

### q-colour — What becomes of `Terminal.color`, now that colour sequences are removed from text?

- drop — The field leaves the contract, and a program writes no colours. — abandons: Coloured output, which 0.1.0 allows: a renderer that reads `terminal.color` stops type-checking, and its author has nothing to use instead.
- marked — A renderer marks the parts that are its own styling, and the runner cleans only the rest. — abandons: The guarantee itself: a program that marks a part holding a foreign value sends its escape sequences to the terminal, and the runner cannot tell.
- named-styles — A renderer names a style from a closed list, such as bold or red, and the runner writes the sequence around the cleaned text. — abandons: A small change: `render`, `notes` and error sentences need a styled form beside plain text, designed before any program has asked for it, while `adopt-in-phax` waits.

Recommendation: drop — The loss is acceptable because phax writes no colours and the README never offers them. Whether holdline reads the field was not checked. Dropping it leaves no way around the protection, and `named-styles` can be added later without weakening it. One cost to accept: the released case `program.root-help` types a literal as `Terminal` with `color`, so that line loses the field although the rule is that a released case is never edited. What the case checks stays the same.

Decision: other — by operator (Rémy Loubradou), 2026-12-29
Why: Terminal.color stays. The values that render and notes receive are cleaned first, so what they return may hold colours written with any library; the runner lets only style sequences through, and removes them where the stream takes no colours. Every other text is cleaned whole. It abandons colours in progress, say and error sentences, and a render that rebuilds a sequence from a cleaned value can still style the text. Advocate: The strongest case for drop: with no sequence let through anywhere, the guarantee has no exception to reason about, and no program known today writes a colour. Principles: C1, C5. Reversibility: costly. Revised: productGoal, terminology, requirements, surface, nonGoals, acceptanceCriteria, planningNote, docsPage.

### q-json — With `--json`, are the control characters that JSON leaves raw (DEL, C1, bidirectional) written in their escaped form?

- escape — The runner writes them as `\u` escapes in the answer and the message lines. — abandons: The bytes of phax's `--json` answers that hold these characters: `adopt-in-phax` must list the difference, and a tool that compares or hashes raw answers sees one.
- raw — The JSON stays as it is today. — abandons: The protection of a person who reads `--json` in a terminal: a raw U+009B starts an escape sequence there, on terminals that act on C1 controls, exactly as in text.

Recommendation: escape — A parser reads the same value, so only the bytes of rare answers change, and one line in phax's release notes covers it. It also makes `--json` the call that is both safe and exact, which matters because JSON printed without `--json` loses the characters.

Decision: escape — by operator (Rémy Loubradou), 2026-12-29
Why: In all the JSON the runner writes, with or without --json, so that the value stays exact and the terminal shows harmless text. Advocate: The strongest case for raw: phax's answers keep their bytes, and a tool that compares or hashes them sees no difference. Principles: S1, S5. Reversibility: cheap. Revised: none.

### q-document-stdout — Is a document written on stdout cleaned? The contract says today that its bytes go out as they are in both modes, while phax's fix cleans every write without `--json`.

- clean-text — Cleaned without `--json`, exact with it. — abandons: The same bytes from `tool export > file` and `tool export --out file`: a document that holds these characters is changed silently by a redirection.
- exact — Exact in both modes, as the contract says today. — abandons: The protection for every command that answers a document: foreign text in it drives the terminal, and phax loses what it has today.
- clean-both — Cleaned in both modes. — abandons: Any exact document on stdout: a program that reads one through `--json` gets a changed document, whose digest no longer matches.

Recommendation: clean-text — It keeps the rule that text is always safe and matches phax. The loss touches only documents that hold these characters, and `--json` and `--out` both give the exact bytes. It leaves one gap: a document shown on a terminal with `--json` is not cleaned, because the runner cannot escape bytes whose format it does not know.

Decision: other — by operator (Rémy Loubradou), 2026-12-29
Why: Cleaned when stdout is a terminal, exact when it is redirected or piped, with or without --json, as ls does with file names. It abandons the protection when another program prints the piped document as it is. Advocate: The strongest case for clean-text: it cleans a document even when another program prints the piped output as it is, and it matches what phax does without `--json`. Principles: C1, C5. Reversibility: cheap. Revised: terminology, requirements, surface, nonGoals, acceptanceCriteria, planningNote, docsPage.

### q-document-file — Does a document written with `--out <path>` stay as the command gave it?

- exact — The file holds the document's bytes unchanged. — abandons: Protection when the file is later shown in a terminal, with `cat` for example.
- clean — The file is cleaned like text. — abandons: The document's integrity: the file differs from what the command answered, with no way left to get the exact bytes in a file from the runner.

Recommendation: exact — A file is not a terminal, and what shows it later is another program's concern. The written-file record states the digest of the document, so the bytes must be the command's.

Decision: exact — by operator (Rémy Loubradou), 2026-12-29
Why: A file is not a terminal, and its bytes must be the ones the command gave. Advocate: The strongest case for clean: a file holding foreign text is often shown with `cat`, and cleaning it would protect that reader too. Principles: S1. Reversibility: cheap. Revised: none.

### q-crash — Does the package offer a function that writes the line for an error that reaches a program's main, as phax's `writeDefect` does?

- offer — The runner's entry exports the function, and the program calls it in its own catch. — abandons: A smaller public surface: the package takes on one more function to keep stable, for errors that happen outside its runner.
- each-program — Each program writes that line itself. — abandons: The protection on that path: each program must remember to clean the error's text, and one that lets Node print the error does not clean it.

Recommendation: offer — The settled reason for cleaning in the runner applies here too: a protection each program must remember is one a program will forget. phax also needs the function to delete its own copy. A program must still call it, so the README's example should show it.

Decision: offer — by operator (Rémy Loubradou), 2026-12-29
Why: A protection that each program must write itself is one a program forgets, as holdline does today. Advocate: The strongest case for each-program: the package keeps a smaller public surface and nothing to hold stable for errors outside its runner. Principles: S1, S4. Reversibility: cheap. Revised: none.

### q-nested-styles — May a styled piece hold another styled piece, such as a bold red word or a red word inside a dim sentence?

- nest — It may, and the outer style resumes when the inner piece ends. — abandons: The simplest rule for a runner in another language: it must remember the styles around a piece, since one sequence ends both bold and dim.
- flat — A style takes plain text only, and the types refuse a styled piece inside another. — abandons: Two styles on one piece: bold red cannot be written, and a program has no way around it.

Recommendation: nest — Bold with a colour is a common way to mark an error. The cost falls on the runner once, and a conformance case holds it, while the limit of `flat` would fall on every program. The body is written on `nest`.

Decision: other — by operator (Rémy Loubradou), 2026-12-29
Why: Moot: the package offers no style functions. The program's own library combines styles. Advocate: The strongest case for nest: style functions of the package with a defined nesting would give every runner the same bytes for combined styles. Principles: E0, S4. Reversibility: cheap. Revised: planningNote.

## 10. Implementation-planning note

Settled:

- The runner does it for every program, and a program has nothing to call or turn on for what the runner writes.
- The set of characters is phax's, with newline and tab kept. The terminology lists it in full.
- A character is removed from text, not replaced by a visible mark.
- New conformance cases hold every runner to it.

Left open:

- The ids of the new conformance cases and how they are split.
- The shape of `Io`. What is known of a stream must travel with it, so that an `Io` whose `out` is its `err` is right with nothing more to say.
- The name, signature and exact text of the crash function. phax's `writeDefect` at commit 6f20509 is the model, because phax's own line must not change.
- What `styleText` does on Node 22.12, the lowest version the package supports. The Node 26 types say that it checks `process.stdout` by default (`validateStream: true`), so an example for `notes` names stderr, and a test without a terminal turns the check off. The plan checks this on 22.12 before the README says it.

Constraints:

- The body follows the verdicts on the arbitrated questions. Where a question's option labels or rationale say otherwise, the verdict and the body apply: the rationale of q-colour is written for dropping the field, and the escaping of q-json covers all the JSON the runner writes, not only with `--json`.
- The cleaning covers every write by construction, so that a write added later cannot skip it. A rendered text is the only one that asks for its style sequences to pass.
- The conformance suite stays free of Node and of a test runner, so its cases write their sequences by hand, and `process` is read in `src/adapters/process-io.ts` only.
- No released conformance case is edited.
- A document given as bytes is decoded before it is written on stdout, which drops a leading byte order mark today. An exact document keeps it. Bytes that are not UTF-8 stay a defect on stdout, as today.
- Comments of the contract that the change makes false are rewritten, such as those on `Document` (its bytes are written as they are in both modes) and on `Terminal` (read once, handed to every renderer).
- The release notes of the next minor version are given what changes for a program: the new shape of `Io`, the cleaned answer that `render` and `notes` receive, `terminal.color` that speaks of stderr in `notes`, carriage returns removed from text, documents cleaned on a terminal, and the new bytes of JSON, `encodedText` and `messages` included. The version, the tag and the publication stay the maintainer's.
- The roadmap item `control-characters` is ticked in the same change. `docs/briefs/adopt-in-phax.md` lists the differences from phax's copy: a redirected document stays exact, all the JSON escapes these characters instead of removing them or leaving them raw, and `render` and `notes` may write colours.
- The README's example and `examples/greet.ts` show the call to the crash function and stay the same program.
- `pnpm check:full` passes with no baseline entry added.

## 11. Docs page

Page: README.md, a new section "Text from elsewhere, and colours" after "A command's texts", and the crash function in the example of "A command"

Reader: A program author whose commands show text they did not write, and who wants to know what the runner does with it, how to get the exact value and how to write a colour.

Example: A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. In JSON the characters are escaped instead, so a parser still reads the original value. A document is cleaned only when it is shown on a terminal, so `tool export > file` keeps its exact bytes.

You can write colours in `render` and `notes`, with any library or with Node's `styleText`:

    render: (finding) => `${styleText("red", "blocking")}: ${finding.message}`

The values these two receive are already cleaned, so a message cannot bring a colour of its own. The runner keeps your colours when the stream is a terminal and NO_COLOR is unset, and removes them everywhere else. In every other text, such as `progress` or the sentence of an error, colours are always removed.

## 12. Decision log

- 2026-12-29 q-colour decided other — operator (Rémy Loubradou) — revised 8 sections
- 2026-12-29 q-json decided escape — operator (Rémy Loubradou)
- 2026-12-29 q-document-stdout decided other — operator (Rémy Loubradou) — revised 7 sections
- 2026-12-29 q-document-file decided exact — operator (Rémy Loubradou)
- 2026-12-29 q-crash decided offer — operator (Rémy Loubradou)
- 2026-12-29 q-nested-styles decided other — operator (Rémy Loubradou) — revised 1 section

## Source spec acceptance criteria (docs/specs/2612291119-control-characters.md, ids from its JSON sidecar)

- `ac-answer` — An answer is cleaned
- `ac-whole-set` — The whole set is removed, and nothing beside it
- `ac-all-writes` — Every other text is cleaned whole
- `ac-residue` — Only the control character of a sequence goes from other text
- `ac-default` — A command written for 0.1.0 is protected as it is
- `ac-input-depth` — The input is cleaned at depth and in keys
- `ac-exact-values` — The other hooks read the exact value
- `ac-colour-kept` — The program's colour is kept on a terminal
- `ac-colour-dropped` — Elsewhere the colour leaves no residue
- `ac-colour-json` — JSON holds no colour
- `ac-foreign` — A value neither adds a colour nor ends one
- `ac-allowlist` — Nothing but style sequences passes
- `ac-notes-document` — Notes beside a document have no colours
- `ac-uncleanable` — An answer that cannot be cleaned is still written
- `ac-nothing-answered` — A command that answers nothing keeps its colours
- `ac-per-stream` — stdout and stderr are decided separately
- `ac-out-is-err` — An Io whose out is its err
- `ac-process-streams` — processIo reads each stream
- `ac-json-answer` — A JSON answer escapes and keeps the value
- `ac-json-others` — The record and the contracts escape and keep the value
- `ac-json-lines` — JSON message lines escape and keep the value
- `ac-json-exports` — The exported functions escape
- `ac-json-unchanged` — JSON without these characters does not change
- `ac-document-screen` — A document on a terminal is cleaned
- `ac-document-exact` — A redirected document is exact
- `ac-document-file` — A document in a file is exact
- `ac-crash` — A crash line is cleaned
- `ac-suite-passes` — The package's runner passes the suite
- `ac-suite-catches` — A faulty runner fails the suite

## Brief

Plan the approved spec `docs/specs/2612291119-control-characters.md`, whole, as its last plan. The body of the spec and
its verdicts are settled: do not reopen them. The roadmap item is `control-characters` in `docs/roadmap.md`.

What to weigh when cutting the phases:
- Each phase leaves the package green and holds a rule with its tests. The new conformance cases come with the rule
  they hold, and the runners with one fault come with them.
- The new shape of `Io` touches the runner, `processIo` and every in-memory `Io` of the tests and of the conformance
  suite (`src/internal/runner/testing/memory-io.ts`, `src/internal/conformance/memory-io.ts`, the property tests).
  Find every one before choosing the phases.
- No released conformance case is edited, and no baseline entry is added. Check that the released cases that compare
  what `render` receives stay true.
- Check what `styleText` does on Node 22.12, the lowest supported version, before the README says it. If no 22.12 is
  installed, the phase says how it is checked.
- `verdicts` and `handsOver` read the exact value while `render` and `notes` read the cleaned one: today one `view`
  serves them all in `compose` of `src/internal/runner/run.ts`.
- The spec's criteria are the acceptance tests. When a criterion disagrees with what the code or Commander really does,
  say it in the plan instead of leaving the run to find it.
- The last phase holds the README, `examples/greet.ts`, the comments made false, `docs/briefs/adopt-in-phax.md`, the
  roadmap's tick and the release notes' material. The version, the tag and the publication are not in the plan.
- Documentation follows the `write-docs` skill of this repository.
- This repository is public.
