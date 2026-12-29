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

You are revising a Draft plan: carry the amendment below into the current document.

Rules:
- Return the whole revised document as one JSON object, as your final message alone, with "$schema" equal to https://docs.phax.run/schemas/plan-document/0.43.0.json.
- Carry the amendment into the body wherever it applies, and leave everything else as it is.
- Never change, remove or reorder a question, open or arbitrated.
- A new ambiguity the amendment raises may be appended at the end of the open questions, under an id the document does not use.
- `sourceSpec`, `completesSpec` and the frontmatter are not revised.
- Write no files: this session is read-only.
- `run.gateProfile` names exactly one of the gate profiles below.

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

## The current document (docs/plans/2612291331-control-characters-plan.md)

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
    "openQuestions": [],
    "arbitratedQuestions": [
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
        "rationale": "The spec's sample shows the message alone, and says that phax's line must not change. phax's `writeDefect` at commit 6f20509 is the model, but it is in another repository that this session could not read, so whoever answers can check it there. The acceptance criterion holds for both options. Phase 06 is written on `message`.",
        "verdict": {
          "kind": "decided",
          "chosen": "message",
          "abandoned": [
            "defect-text"
          ],
          "why": "phax's writeDefect at commit 6f20509 and holdline's main both write the message alone, checked on 2026-12-29, so nothing changes for the people who use them.",
          "advocate": "The strongest case for defect-text: a crash that escaped the runner is a bug, and its name and stack say where it was thrown, so a person can report it without the program writing anything more, and it reads like every other defect the runner writes.",
          "principles": [
            "C1",
            "C5"
          ],
          "reversibility": "cheap",
          "by": {
            "kind": "operator",
            "name": "Rémy Loubradou"
          },
          "at": "2026-12-29T13:45:06.370Z",
          "revised": [],
          "phase": "phase-06"
        },
        "history": []
      }
    ]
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

## The amendment

Two facts have changed since the draft. Update only what they make false or needless, and keep the phases as they are.

1. `styleText` was checked on Node 22.12.0 on 2026-12-29, in a pipe and on a terminal:
   - `styleText("red", "x")` gives `\u001b[31mx\u001b[39m` when stdout is a terminal, and `x` in a pipe or with NO_COLOR.
   - With `{ stream: process.stderr }` it does the same from stderr.
   - With `{ validateStream: false }` it gives the sequences everywhere.
   - `styleText(["bold", "red"], "x", { validateStream: false })` gives `\u001b[1m\u001b[31mx\u001b[39m\u001b[22m`.
   So the default already checks stdout on the lowest supported version. In phase 07, replace the check, the `node -e`
   command and the hand-over to the operator with these facts, in the instructions, the order, the verification and the
   handoff. Correct the line under the required commands that calls Node 22.12 an exception to watch. The README may say
   that `styleText` looks at stdout unless it is told of another stream, and shows `{ stream: process.stderr }` for
   `notes`.
2. The spec's criterion ac-json-others was corrected and the spec approved again: it now speaks of a schema's
   `description`, as the plan proposed. The arbitration on the contracts, the introduction that counts the places where
   the spec disagrees with the code, and phase 02's note no longer describe a disagreement. Keep the instruction that no
   `summary` key is added to the contracts, because the released case `catalogue.command` pins the entry.

