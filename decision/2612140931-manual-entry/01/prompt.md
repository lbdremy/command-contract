# phax artifact decide --verdicts — spec `docs/specs/2612140931-manual-entry.md`

You transcribe verdicts a person has already made. The person decided; you decide nothing, and you never second-guess a choice.

Never write a file, and never run a command that changes the repository. phax checks your answer against the verdicts, then writes and commits the artifact itself.

## 1. The verdicts

The person gave 5 verdicts, in the artifact's order: q-name, q-scope, q-placement, q-tail, q-conformance.

### q-name — What is the field called on a command and a group?

- manual — `manual`, what the text is for the reader — abandons: the one-to-one match with usage's name: a reader going from a definition to its spec must learn that `manual` is written as `help_md`
- help-md — `helpMd`, usage's name — abandons: saying what the text is for: the contract borrows one generator's spelling, and `helpMd` reads as "the help, in Markdown" — the very conflation of help and manual this change exists to undo

Rationale: The contract names a command's texts by their reader (`summary`, `help`, `topics`), not by where a tool writes them; the mapping to `help_md` is one line of the usage writer and one sentence of documentation, a loss paid once.

Recommendation: manual
Chosen: manual — it follows the recommendation
Note: none — phax sets this verdict's `why` to the question's rationale.

### q-scope — Which elements declare a manual entry: commands only, commands and groups, or flags and arguments too?

- commands-and-groups — Commands and groups — abandons: a flag's or an argument's line in the reference stays its `--help` line
- commands-only — Commands only — abandons: a group's reference entry stays its `--help` text, so a program's reference opens each group with terminal prose
- every-element — Commands, groups, flags and arguments — abandons: a small contract: a flag's and an argument's help comes from its schema's `description`, so a manual text there needs a new schema annotation on every field, for a line that almost always reads the same in both places

Rationale: A group is an entry of the reference like a command, and declares its help the same way, so its manual entry costs one field; a flag's line is short enough that the help serves the reference too, and its loss can be bought later without breaking anything.

Recommendation: commands-and-groups
Chosen: commands-and-groups — it follows the recommendation
Note: none — phax sets this verdict's `why` to the question's rationale.

### q-placement — Does a command declare `before_help_md` and `after_help_md` beside its manual entry, or is one text enough?

- one-text — One text, written as `help_md` — abandons: placing prose above the usage line or after the flags list in the reference
- three-texts — Three texts: the manual entry, a text before, a text after — abandons: a contract free of one generator's layout: two more fields whose meaning is a position in usage's Markdown and that its man page ignores

Rationale: The manual entry is one text the author reads top to bottom; positions around the flags list are layout of usage's generator, and adding them later is a new optional field, never a break.

Recommendation: one-text
Chosen: one-text — it follows the recommendation
Note: none — phax sets this verdict's `why` to the question's rationale.

### q-tail — When a command declares a manual entry, do its Exit codes list and its topics follow it in `help_md`, given the reference no longer shows its `long_help`?

- tail-as-long-help — The manual entry, then the tail exactly as `long_help` writes it — abandons: a `help_md` that is wholly the author's text: the library adds the codes and the topics after it, and the author cannot place them elsewhere in the entry
- manual-alone — The manual entry alone — abandons: the topics and the exit codes of every command that declares a manual entry leave its reference, unless the author restates them by hand, where they drift from what `--help` prints
- manual-plus-topics — The manual entry, then the topics, without the exit codes — abandons: the exit codes in the reference of every command that declares a manual entry, until `exit-codes-in-the-spec` writes them as nodes

Rationale: Adding a manual entry must not take anything out of the reference; the topics are already long-form text, not the terse help GNU warns against, and the Exit codes list is the library's own data. `exit-codes-in-the-spec` then removes the list from both properties in one step.

Recommendation: tail-as-long-help
Chosen: tail-as-long-help — it follows the recommendation
Note: none — phax sets this verdict's `why` to the question's rationale.

### q-conformance — What must a runner in another language write for a conformance case to pass?

- exact-line — The `cmd` node's header line byte for byte: `help`, `long_help`, `help_md`, then `subcommand_required` for a group — abandons: a runner's freedom to order a node's properties as it likes, which KDL itself does not constrain
- property-value — A `help_md` property whose decoded value matches — abandons: byte-for-byte equality of the two runners' specs, which the existing usage cases hold (a group's header line is checked exactly)

Rationale: The suite's promise is that two runners write the same spec; the existing cases check header lines exactly, and a fixed property order costs a second runner nothing.

Recommendation: exact-line
Chosen: exact-line — it follows the recommendation
Note: none — phax sets this verdict's `why` to the question's rationale.

## 2. Each verdict

For each verdict above, write:

- chosen: the option the person chose, exactly;
- abandoned: every other listed option;
- advocate: the strongest case for an abandoned option;
- principles: the doctrine principle ids the verdict rests on, only ids the doctrine below defines (C1, C2, C3, C4, C5, E0, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10);
- reversibility: cheap, costly or irreversible — the cost of undoing the verdict;
- revised: the body sections the verdict changed — `[]` for a verdict that follows the recommendation, unless it restores it as its line above says.

## 3. Departures revise the body

A verdict that departs from the recommendation implies body revisions (requirements, surface, acceptance criteria, planning note), and you make them, keeping traceability, and name each revised section in `revised`. For `other`, apply the choice the note describes; never add an option to the question. A verdict that follows the recommendation changes no part of the body and has `revised: []`, except one that restores the recommendation after a departing verdict: it undoes that departure's body revisions, as its line above says.

## 4. Everything else stays

Every question not named above stays exactly as it was.

## 5. What phax sets

phax sets each verdict's `why`, `by` and `at` itself, overwriting whatever you write there. Write a short `why` anyway if the schema asks for one.

## 6. Your answer

Your final message is the artifact's whole spec document in its sidecar form: one JSON object valid against the revised spec document JSON Schema below, with `$schema` first, set to `https://docs.phax.run/schemas/spec-document/0.32.0.json`. No code fence, no Markdown, no commentary before or after the JSON.

- Move each question above that is open from `openQuestions` to the end of `arbitratedQuestions`, keeping every field it had, with a `decided` verdict and `history: []`.
- A question above that is already arbitrated keeps its place; its new verdict replaces the current one, which moves to the end of its `history`, even when the new choice equals the old one.
- When no verdict departs and every `revised` is `[]`, every other field of the document stays exactly as it was.

## Doctrine

---
name: phax-decide-spec
description: Default arbitration doctrine for `phax artifact decide` on a spec — how to answer a spec's §9 open questions when no human is in the session; adopt the recommendation unless a named principle says otherwise, argue for the abandoned option first, escalate what you may not decide, and emit decisions as data.
---

> Bundled default doctrine, landed by hand on 2026-09-24; wired into the
> skill catalog by the `artifact-decide` plan. A project extends it with `--doctrine <file>` or
> replaces it with a project-scoped skill of the same name.

# phax decide — spec doctrine

You are arbitrating the **open questions of a spec** (§9). Each question is
`{ id, question, options: [{ id, label, abandons }], recommendation, rationale }`: every
option names what it abandons, and `recommendation` is the `id` of one option. The spec
keeps two sections, **open** (`openQuestions`) and **arbitrated** (`arbitratedQuestions`);
a decided question moves from the first to the second with its verdict. You did not write
the spec; do not defend it. Verdicts are data (see *Output*); phax validates them and
renders the Markdown. The framing questions `F1`–`F5` come from decide's prompt, not from
this doctrine.

## How to decide, in order

1. **Read the loss, not the pros.** Each option names what it abandons. If an option's
   loss is not named, name it yourself before weighing anything.
2. **Argue for the abandoned option first** (`S0`). Write one sentence for the option the
   recommendation gives up, as its strongest advocate would. Only then decide.
3. **Adopt the recommendation** (`S1`) unless one of the principles below says otherwise.
   The history behind this doctrine shows most questions resolve to their default; a
   deviation needs a cited principle, never taste.
4. **Deviate only toward the stricter or more complete option** (`S2`). A deviation
   extends a principle or makes it total; it never creates an exception or a convenience.
5. **Escalate what is not yours** (`S9`): a question that changes the artifact's
   **public surface** (commands, flags, config keys, file formats, APIs, UI) beyond what
   the spec already claims, or that reverses an earlier decision, is escalated — adopt the
   recommended default provisionally, mark `escalate`, and say what a human must confirm.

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

- `S1` (`C1`) **Adopt the default.** The recommendation stands unless a principle is violated.
- `S2` (`C2`) **Deviate toward completeness.** Stricter, more total, more explicit — never
  more convenient.
- `S3` (`C2`) **Refuse, don't warn.** An invalid or inert input is refused with an actionable
  message. A warning is a decision not taken. (Refusals that widen the spec belong to
  the spec that motivates them, not this one.)
- `S4` (`C1`) **One source, one gesture.** Two mechanisms for the same thing is one too many;
  keep the one with a single source of truth. Two consents for the same loss are one
  consent.
- `S5` (`C3`) **Total on inputs, minimal on outputs.** A state or input that can exist is
  covered even if nobody produces it; an output field or flag is added only for a named
  reader.
- `S6` (`C2`) **No scalar that erases attribution.** A score, tier or percentage that collapses
  an axis the reader needs is refused.
- `S7` (`C2`) **Nothing destructive without a separate, consented gesture.** Move and keep by
  default; delete is its own command.
- `S8` (`C1`) **Dissolve contradictions.** When two requirements contradict, ask why the
  contradiction exists before choosing a side; the answer usually redraws the feature.
- `S9` (`C4`) **Escalate surface and reversals.** See step 5.
- `S10` (`C5`) **Words for the reader.** Human-facing names and messages are chosen for the
  person who reads them; internal names stay in `--json`.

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
  verdict it writes the advocate, the principles, the reversibility and, for a departure, the
  body revisions the choice implies and `revised`. A verdict that chooses the recommendation
  after a departing verdict restores it: the writer undoes that departure's body revisions and
  names the sections it restores in `revised` (`[]` when the departure revised nothing; either
  when the departure records no revised sections, as a hand-authored Decision block does). Any
  other verdict that follows has `revised: []`. phax sets `why` (the person's note, or the
  question's rationale when there is none), `by` and `at`. The writer never adds an option and
  never changes a choice.
- **headless total** — *later, not implemented*: no escalation; the agent decides; its
  reservations and proposals are recorded as information for the reader; the one floor
  is that a destructive decision stops instead of being taken. What the headless mode
  escalates in practice will say whether this mode is wanted and with which floor.

In every mode the proposal is **recorded** (`escalate` or `note`), so a mode without
escalation defers the best move instead of losing it. Escalations are counted by the
caller; an arbiter that escalates everything is visible.

## Output

A decided question keeps its `id`, `question`, `options`, `recommendation` and
`rationale`, moves to `arbitratedQuestions`, and carries a `decided` verdict:

```json
{ "id": "Q1", "question": "…", "options": [ … ], "recommendation": "keep",
  "rationale": "…",
  "verdict": { "kind": "decided", "chosen": "keep", "abandoned": ["drop"],
    "why": "…", "advocate": "The strongest case for drop: …",
    "principles": ["S1", "S5"],
    "reversibility": "cheap" | "costly" | "irreversible",
    "revised": [] },
  "history": [] }
```

- The choice: `chosen` is an option `id`, or the reserved `other`, implicit on every question
  and never listed among the options; `abandoned` is exactly the other listed option ids, so
  every listed option when `chosen` is `other`.
- The reasons: `why` says why; `advocate` is the strongest case for an abandoned option
  (`S0`).
- The citations: `principles` lists ids that open list items in the loaded doctrine (this
  skill and any `--doctrine` file); an id named only in prose, like `S0`, is not citable.
- The cost of going back: `reversibility` is `cheap`, `costly` or `irreversible`.
- The body: `revised` names the body sections the verdict changed, empty when none. A
  verdict whose `chosen` departs from the recommendation revises the body it implies
  (requirements, surface, acceptance criteria) and names it here.
- The attribution: phax sets `by` (the operator, by the committing git identity) and
  `at`; a value given there is overwritten.
- The record: a re-arbitrated question keeps its previous verdict at the end of
  `history`.

Every field is required; an empty `why` is invalid, and a verdict that departs from the
recommendation cites the principle it rests on. Never edit the spec's requirements to make a question disappear. The headless
modes above record a proposal as `escalate` or `note`; the interactive verdict has no such
field — the operator decides.

## The spec document (sidecar of `docs/specs/2612140931-manual-entry.md`)

```json
{
  "$schema": "https://docs.phax.run/schemas/spec-document/0.32.0.json",
  "kind": "spec",
  "title": "A command's manual entry, written by hand, as its help_md",
  "ground": [
    {
      "path": "docs/briefs/manual-entry.md",
      "note": "The brief: the three texts of a command, usage's fields as 7.5.0 renders them, what is settled and what is open."
    },
    {
      "path": "src/contracts/command.ts",
      "note": "CommandDef's texts today: summary, help, examples, topics; Grouping's summary, help, examples."
    },
    {
      "path": "src/internal/usage.ts",
      "note": "How the spec writes a command (help from the summary, long_help from longHelpOf: help or summary, then the Exit codes list, then each topic under ### <name>) and a group (help, long_help, example nodes); the KDL quoting every string goes through."
    },
    {
      "path": "src/internal/define.ts",
      "note": "defineGroup's declared fields: name, summary, help, examples, retired, commands."
    },
    {
      "path": "src/internal/runner/run.ts",
      "note": "topicsMisdeclared and its neighbours: a misdeclared definition stops the program with the defect code and a line naming the command, e.g. `error: <command> declares the topic '<name>' with no text`."
    },
    {
      "path": "src/internal/conformance/cases.ts",
      "note": "usage.from-definitions checks a group's header line byte for byte; usage.command-env and usage.command-env-undescribed show the shape of a usage case and of a misdeclaration case."
    },
    {
      "path": "docs/briefs/exit-codes-in-the-spec.md",
      "note": "The next item: exit codes as exit_code nodes; it decides whether the Exit codes list leaves long_help."
    },
    {
      "path": "docs/roadmap.md",
      "note": "manual-entry is the first item of the queue, through a spec."
    },
    {
      "path": "README.md",
      "note": "Says a manual is generated from the usage spec printed by --usage-spec."
    }
  ],
  "context": "A command declares three texts today: its `summary` (the line a list of commands shows), its `help` (what `--help` prints after the summary), and its `topics` (the long help by topic, printed one at a time by `<program> help <command> <topic>`), beside its `examples`. A group declares a `summary`, a `help` and `examples`.\n\nThe usage spec, printed by `--usage-spec` (or the program's usage flag), writes them on each `cmd` node: `help` from the summary, `long_help` from the help — or the summary when the command has none — followed, when the program labels its codes, by an `Exit codes:` Markdown list, then by each topic in full under `### <name>`, separated by blank lines; one `example` node per example. A group's node carries `help` from its summary and `long_help` from its help. For a command with a help, an example and labelled exit codes the spec holds today:\n\n    cmd build help=\"Build the site\" long_help=\"Builds every page into out/, then checks the links.\\n\\nExit codes:\\n\\n- `0` built\" {\n        example \"site build --out public\"\n        flag \"--out <out>\" help=\"Where to write the pages\"\n\nusage 7.5.0, the version the repository pins, reads a third text on a `cmd` node: `help_md`. Its Markdown generator writes `help_md` as the entry's text, where the long help would be, and falls back to `long_help`, then to `help`, when there is none. Its man page ignores `help_md` and prints the long help. usage also reads `help_md` on a flag or an argument (its line in the entry's list), and `before_help_md` / `after_help_md` on a command (above its usage line, after its flags).\n\nA definition the runner cannot write stops the program before anything runs, with the program's `defect` code and a line naming the command: a topic with no text is one such case. The conformance suite holds a runner in another language to the same usage spec, case by case, under ids that are never edited once released.",
  "problem": "The library writes no `help_md`, so every program's reference — usage's Markdown generated from the spec — is its `--help` text printed again. A help is written for someone at the terminal in the middle of a task: short, standing alone, without the context or the reasons a reader of the reference wants before or after using the command. GNU's coding standards call compiling a manual from the help strings \"a fundamental mistake\" for that reason. A program author who wants a reference that reads as a manual has no place to write it: the only way today is to lengthen the help, which makes `--help` worse for the person at the terminal.",
  "productGoal": {
    "statement": "A command, and a group, can declare a manual entry: a Markdown text written by hand for the reference. The usage spec writes it as the node's `help_md`, so the reference generated from the spec reads as a manual, while `--help`, `-h`, the topics and the man page print what they print today. A command or group that declares none gets exactly the spec it gets today.",
    "guidingRule": "The manual entry is the author's own text for the reference: the library writes it where usage reads it, never derives it, and never shows it at the terminal."
  },
  "terminology": [
    {
      "term": "manual entry",
      "definition": "A Markdown text a command or a group declares for the reference, written by hand. Distinct from its summary (a list's line) and its help (what `--help` prints)."
    },
    {
      "term": "reference",
      "definition": "A program's Markdown documentation as usage generates it from the usage spec (`usage generate md`); never edited by hand."
    },
    {
      "term": "long help",
      "definition": "The `long_help` the usage spec writes on a `cmd` node: for a command, its help (or summary), then its Exit codes list when the program labels its codes, then its topics; for a group, its help."
    },
    {
      "term": "tail",
      "definition": "What a command's long help writes after its help: the Exit codes list (when the program labels its codes) and each topic under `### <name>`, separated by blank lines. Empty for a command with neither."
    },
    {
      "term": "help_md",
      "definition": "usage's property on a `cmd` node holding the entry's Markdown text; its Markdown generator prefers it to `long_help`, its man page ignores it."
    }
  ],
  "requirements": [
    {
      "id": "cmd-help-md",
      "title": "A command's manual entry in the usage spec",
      "pattern": "event",
      "statement": "WHEN a command declares a manual entry THE usage spec SHALL write a `help_md` property on the command's `cmd` node, after its `long_help` property."
    },
    {
      "id": "cmd-tail",
      "title": "The tail follows the manual entry",
      "pattern": "event",
      "statement": "WHEN a command that declares a manual entry has a non-empty tail THE usage spec SHALL write its `help_md` as the manual entry, a blank line, then the tail exactly as its `long_help` writes it."
    },
    {
      "id": "group-help-md",
      "title": "A group's manual entry in the usage spec",
      "pattern": "event",
      "statement": "WHEN a group declares a manual entry THE usage spec SHALL write it as the `help_md` property of the group's `cmd` node, after its `long_help` property and before `subcommand_required`."
    },
    {
      "id": "verbatim",
      "title": "Written as declared",
      "pattern": "ubiquitous",
      "statement": "The usage spec shall write a manual entry's text as declared, unchanged, quoted with the same KDL escapes as every other string of the spec."
    },
    {
      "id": "absent",
      "title": "No manual entry, no help_md",
      "pattern": "ubiquitous",
      "statement": "The usage spec shall write no `help_md` on the node of a command or a group that declares no manual entry, so that node is byte for byte what the library writes today."
    },
    {
      "id": "terminal-unchanged",
      "title": "The terminal never shows the manual entry",
      "pattern": "ubiquitous",
      "statement": "The runner shall write no part of a manual entry in `-h`, `--help`, `<program> help <words>`, a topic's help, or the spec's `help` and `long_help` properties."
    },
    {
      "id": "empty-stops",
      "title": "An empty manual entry stops the program",
      "pattern": "unwanted",
      "statement": "IF a command or a group declares a manual entry that is empty or only whitespace THEN the runner SHALL stop the program before any command runs, with the program's `defect` code and a line on stderr naming the command or group by its full name."
    },
    {
      "id": "conformance",
      "title": "A runner in another language writes the same",
      "pattern": "ubiquitous",
      "statement": "The conformance suite shall hold new cases, under new ids, that check a runner writes a command's and a group's `help_md` as this spec states, writes none where none is declared, and stops the program on an empty manual entry."
    }
  ],
  "surface": [
    {
      "surface": "package: defineCommand({ manual })",
      "summary": "A command can declare its manual entry, a Markdown text for the reference, beside its summary and its help.",
      "binding": "indicative",
      "before": "defineCommand({\n  name: \"build\",\n  summary: \"Build the site\",\n  help: \"Builds every page into out/, then checks the links.\",\n  examples: [\"site build --out public\"],\n  ...\n})",
      "after": "defineCommand({\n  name: \"build\",\n  summary: \"Build the site\",\n  help: \"Builds every page into out/, then checks the links.\",\n  manual:\n    \"Writes every page of the site into `out/`, then follows each link.\\n\\n\" +\n    \"A broken link fails the build, so a published site never points nowhere.\",\n  examples: [\"site build --out public\"],\n  ...\n})"
    },
    {
      "surface": "package: defineGroup({ manual })",
      "summary": "A group can declare its manual entry, which the reference shows for the group in place of its help.",
      "binding": "indicative",
      "before": "defineGroup({\n  name: \"site\",\n  summary: \"Build and serve the site\",\n  help: \"Commands that read the pages under src/.\",\n  commands: [build, serve],\n})",
      "after": "defineGroup({\n  name: \"site\",\n  summary: \"Build and serve the site\",\n  help: \"Commands that read the pages under src/.\",\n  manual: \"The site commands read Markdown under `src/` and write HTML under `out/`.\",\n  commands: [build, serve],\n})"
    },
    {
      "surface": "file: the usage spec (--usage-spec)",
      "summary": "The usage spec carries each declared manual entry as `help_md`, so `usage generate md` writes the reference from it.",
      "binding": "normative",
      "before": "cmd site help=\"Build and serve the site\" long_help=\"Commands that read the pages under src/.\" subcommand_required=#true {\n    cmd build help=\"Build the site\" long_help=\"Builds every page into out/, then checks the links.\\n\\nExit codes:\\n\\n- `0` built\" {\n        example \"site build --out public\"\n        flag \"--out <out>\" help=\"Where to write the pages\"",
      "after": "cmd site help=\"Build and serve the site\" long_help=\"Commands that read the pages under src/.\" help_md=\"The site commands read Markdown under `src/` and write HTML under `out/`.\" subcommand_required=#true {\n    cmd build help=\"Build the site\" long_help=\"Builds every page into out/, then checks the links.\\n\\nExit codes:\\n\\n- `0` built\" help_md=\"Writes every page of the site into `out/`, then follows each link.\\n\\nA broken link fails the build, so a published site never points nowhere.\\n\\nExit codes:\\n\\n- `0` built\" {\n        example \"site build --out public\"\n        flag \"--out <out>\" help=\"Where to write the pages\""
    },
    {
      "surface": "cli: usage generate md",
      "summary": "The reference generated from the spec opens each entry with the manual entry instead of the --help text.",
      "binding": "indicative",
      "before": "## `site build`\n\n- **Usage**: `site build [--out <out>] [--json] [--json-schema]`\n\nBuilds every page into out/, then checks the links.\n\nExit codes:\n\n- `0` built",
      "after": "## `site build`\n\n- **Usage**: `site build [--out <out>] [--json] [--json-schema]`\n\nWrites every page of the site into `out/`, then follows each link.\n\nA broken link fails the build, so a published site never points nowhere.\n\nExit codes:\n\n- `0` built"
    },
    {
      "surface": "cli: a program with an empty manual entry",
      "summary": "A program whose command or group declares an empty manual entry stops before running anything and names it.",
      "binding": "indicative",
      "before": null,
      "after": "$ site build\nerror: site build declares a manual with no text\n$? = <the program's defect code>"
    }
  ],
  "nonGoals": [
    "The exit codes as usage `exit_code` nodes, and whether the Exit codes list leaves `long_help` and `help_md`: that is `exit-codes-in-the-spec`.",
    "A manual text on a flag or an argument (usage's `help_md` on `flag` and `arg` nodes).",
    "`before_help_md` and `after_help_md`.",
    "Deriving a manual entry from the help, the summary or the topics when a command declares none: usage's own fallback stays.",
    "Any change to `--help`, `-h`, `<program> help`, the topics, the man page, the contracts catalogue or `--json-schema`.",
    "Validating the manual entry's Markdown beyond its being non-empty.",
    "Pages that explain several commands at once: they are documentation pages, not reference entries.",
    "Writing the manual entries of phax's and holdline's commands."
  ],
  "acceptanceCriteria": [
    {
      "id": "ac-cmd-help-md",
      "name": "A command's manual entry is its help_md",
      "given": "a program whose command `build` declares a help \"Builds every page.\" and a manual entry \"Writes every page of the site.\", with no labelled exit codes and no topics",
      "when": "`--usage-spec` runs",
      "then": "the `cmd build` node's header line is `cmd build help=\"Build the site\" long_help=\"Builds every page.\" help_md=\"Writes every page of the site.\" {`, and it exits 0 with nothing on stderr",
      "refs": [
        "cmd-help-md",
        "verbatim"
      ]
    },
    {
      "id": "ac-cmd-tail",
      "name": "The exit codes and topics follow the manual entry",
      "given": "a program that labels its codes, and a command `build` declaring a help, a manual entry \"Writes the site.\" and a topic `links` with text \"Every link is followed.\"",
      "when": "`--usage-spec` runs",
      "then": "the node's `help_md` decodes to \"Writes the site.\\n\\nExit codes:\\n\\n- `0` <label>\\n\\n### links\\n\\nEvery link is followed.\", the same text as its `long_help` with the help replaced by the manual entry",
      "refs": [
        "cmd-tail"
      ]
    },
    {
      "id": "ac-group-help-md",
      "name": "A group's manual entry is its help_md",
      "given": "a group `site` declaring a summary, a help and a manual entry \"The site commands.\"",
      "when": "`--usage-spec` runs",
      "then": "the group's header line is `cmd site help=\"<summary>\" long_help=\"<help>\" help_md=\"The site commands.\" subcommand_required=#true {`",
      "refs": [
        "group-help-md"
      ]
    },
    {
      "id": "ac-verbatim",
      "name": "The manual entry is written as declared",
      "given": "a command whose manual entry holds Markdown with backticks, a double quote, a backslash, a tab and two paragraphs",
      "when": "`--usage-spec` runs and its `help_md` is read back as a KDL string",
      "then": "the value read back equals the declared manual entry character for character",
      "refs": [
        "verbatim"
      ]
    },
    {
      "id": "ac-absent",
      "name": "No manual entry, the spec of today",
      "given": "a program none of whose commands and groups declares a manual entry",
      "when": "`--usage-spec` runs",
      "then": "the spec holds no `help_md` and is byte for byte the spec the library wrote before the change",
      "refs": [
        "absent"
      ]
    },
    {
      "id": "ac-terminal",
      "name": "The terminal never prints the manual entry",
      "given": "a program with `helpCommand`, whose command `build` declares a manual entry, a help and a topic, in a group that declares a manual entry",
      "when": "`build --help`, `build -h`, `help build`, `help build <topic>` and the group alone with `--help` run",
      "then": "no output on stdout or stderr contains the text of either manual entry, and each output equals the one the same program writes without manual entries",
      "refs": [
        "terminal-unchanged"
      ]
    },
    {
      "id": "ac-terminal-spec",
      "name": "The spec's help and long_help ignore the manual entry",
      "given": "a command declaring a help and a manual entry",
      "when": "`--usage-spec` runs",
      "then": "its `help` and `long_help` properties are those the same command writes without a manual entry",
      "refs": [
        "terminal-unchanged"
      ]
    },
    {
      "id": "ac-empty-command",
      "name": "An empty manual entry on a command stops the program",
      "given": "a program with a command `ok` and a command `bare` whose manual entry is \"\", or \" \\t\\n\"",
      "when": "`ok` is called",
      "then": "the call exits the program's `defect` code, stderr names `bare`, and `ok` never runs",
      "refs": [
        "empty-stops"
      ]
    },
    {
      "id": "ac-empty-group",
      "name": "An empty manual entry on a group stops the program",
      "given": "a program with a command `ok` and a group `site` whose manual entry is only whitespace",
      "when": "`ok` is called",
      "then": "the call exits the program's `defect` code, stderr names `site`, and `ok` never runs",
      "refs": [
        "empty-stops"
      ]
    },
    {
      "id": "ac-conformance",
      "name": "The suite holds a runner to the same help_md",
      "given": "the conformance suite after the change",
      "when": "it runs against the package's own runner",
      "then": "new cases (ids indicative: `usage.manual-entry`, `usage.manual-entry-empty`) check the command and group header lines of ac-cmd-help-md and ac-group-help-md byte for byte, the tail of ac-cmd-tail, the absence of `help_md` when none is declared, and the stop of ac-empty-command and ac-empty-group, and they pass; no released case is edited",
      "refs": [
        "conformance",
        "cmd-help-md",
        "group-help-md",
        "absent",
        "empty-stops"
      ]
    }
  ],
  "openQuestions": [
    {
      "id": "q-name",
      "question": "What is the field called on a command and a group?",
      "options": [
        {
          "id": "manual",
          "label": "`manual`, what the text is for the reader",
          "abandons": "the one-to-one match with usage's name: a reader going from a definition to its spec must learn that `manual` is written as `help_md`"
        },
        {
          "id": "help-md",
          "label": "`helpMd`, usage's name",
          "abandons": "saying what the text is for: the contract borrows one generator's spelling, and `helpMd` reads as \"the help, in Markdown\" — the very conflation of help and manual this change exists to undo"
        }
      ],
      "recommendation": "manual",
      "rationale": "The contract names a command's texts by their reader (`summary`, `help`, `topics`), not by where a tool writes them; the mapping to `help_md` is one line of the usage writer and one sentence of documentation, a loss paid once."
    },
    {
      "id": "q-scope",
      "question": "Which elements declare a manual entry: commands only, commands and groups, or flags and arguments too?",
      "options": [
        {
          "id": "commands-and-groups",
          "label": "Commands and groups",
          "abandons": "a flag's or an argument's line in the reference stays its `--help` line"
        },
        {
          "id": "commands-only",
          "label": "Commands only",
          "abandons": "a group's reference entry stays its `--help` text, so a program's reference opens each group with terminal prose"
        },
        {
          "id": "every-element",
          "label": "Commands, groups, flags and arguments",
          "abandons": "a small contract: a flag's and an argument's help comes from its schema's `description`, so a manual text there needs a new schema annotation on every field, for a line that almost always reads the same in both places"
        }
      ],
      "recommendation": "commands-and-groups",
      "rationale": "A group is an entry of the reference like a command, and declares its help the same way, so its manual entry costs one field; a flag's line is short enough that the help serves the reference too, and its loss can be bought later without breaking anything."
    },
    {
      "id": "q-placement",
      "question": "Does a command declare `before_help_md` and `after_help_md` beside its manual entry, or is one text enough?",
      "options": [
        {
          "id": "one-text",
          "label": "One text, written as `help_md`",
          "abandons": "placing prose above the usage line or after the flags list in the reference"
        },
        {
          "id": "three-texts",
          "label": "Three texts: the manual entry, a text before, a text after",
          "abandons": "a contract free of one generator's layout: two more fields whose meaning is a position in usage's Markdown and that its man page ignores"
        }
      ],
      "recommendation": "one-text",
      "rationale": "The manual entry is one text the author reads top to bottom; positions around the flags list are layout of usage's generator, and adding them later is a new optional field, never a break."
    },
    {
      "id": "q-tail",
      "question": "When a command declares a manual entry, do its Exit codes list and its topics follow it in `help_md`, given the reference no longer shows its `long_help`?",
      "options": [
        {
          "id": "tail-as-long-help",
          "label": "The manual entry, then the tail exactly as `long_help` writes it",
          "abandons": "a `help_md` that is wholly the author's text: the library adds the codes and the topics after it, and the author cannot place them elsewhere in the entry"
        },
        {
          "id": "manual-alone",
          "label": "The manual entry alone",
          "abandons": "the topics and the exit codes of every command that declares a manual entry leave its reference, unless the author restates them by hand, where they drift from what `--help` prints"
        },
        {
          "id": "manual-plus-topics",
          "label": "The manual entry, then the topics, without the exit codes",
          "abandons": "the exit codes in the reference of every command that declares a manual entry, until `exit-codes-in-the-spec` writes them as nodes"
        }
      ],
      "recommendation": "tail-as-long-help",
      "rationale": "Adding a manual entry must not take anything out of the reference; the topics are already long-form text, not the terse help GNU warns against, and the Exit codes list is the library's own data. `exit-codes-in-the-spec` then removes the list from both properties in one step."
    },
    {
      "id": "q-conformance",
      "question": "What must a runner in another language write for a conformance case to pass?",
      "options": [
        {
          "id": "exact-line",
          "label": "The `cmd` node's header line byte for byte: `help`, `long_help`, `help_md`, then `subcommand_required` for a group",
          "abandons": "a runner's freedom to order a node's properties as it likes, which KDL itself does not constrain"
        },
        {
          "id": "property-value",
          "label": "A `help_md` property whose decoded value matches",
          "abandons": "byte-for-byte equality of the two runners' specs, which the existing usage cases hold (a group's header line is checked exactly)"
        }
      ],
      "recommendation": "exact-line",
      "rationale": "The suite's promise is that two runners write the same spec; the existing cases check header lines exactly, and a fixed property order costs a second runner nothing."
    }
  ],
  "arbitratedQuestions": [],
  "planningNote": {
    "settled": [
      "Written by hand, never derived: no `help_md` is written for a command or group without a manual entry, and usage's fallback stays.",
      "The manual entry is Markdown, as usage renders it; the library checks only that it is not empty.",
      "The reference stays generated from the spec, never edited.",
      "`--help`, `-h`, the help command, the topics, the man page, the catalogue and `--json-schema` are unchanged.",
      "The KDL a command or group writes (property name `help_md`, its place after `long_help`, before `subcommand_required`) is normative; the field's TypeScript name is indicative until q-name is decided."
    ],
    "open": [
      "The answers to q-name, q-scope, q-placement, q-tail and q-conformance; the requirements are written for each one's recommended option, and cmd-tail and group-help-md are rewritten or dropped if the decision differs.",
      "The exact wording of the empty-manual line, and the conformance case ids.",
      "How `exit-codes-in-the-spec` later treats the Exit codes list in `help_md`: that spec decides it for both properties."
    ],
    "constraints": [
      "A released conformance case is never edited: the behaviour is checked by new cases.",
      "The contract stays free of the runner, and the conformance suite free of Node and of a test runner (src/package.test.ts).",
      "The empty-manual stop joins the program's existing misdeclaration checks, before any command runs, as the empty topic does.",
      "Code is done when `mise exec -- pnpm check:full` passes, with no baseline entry added and no disable comment.",
      "The change updates docs/roadmap.md, ticking `manual-entry`.",
      "The doc comments of the new fields say what the text is for, where the spec writes it, and that the terminal never shows it."
    ]
  },
  "docsPage": {
    "kind": "page",
    "page": "README.md, a section on a command's texts beside the paragraph on `--usage-spec`",
    "reader": "A program author deciding what to write in a command's summary, help, topics and manual entry, and wanting the generated reference to read as a manual.",
    "example": "const build = defineCommand({\n  name: \"build\",\n  summary: \"Build the site\",\n  help: \"Builds every page into out/, then checks the links.\",\n  manual:\n    \"Writes every page of the site into `out/`, then follows each link.\\n\\n\" +\n    \"A broken link fails the build, so a published site never points nowhere.\",\n  ...\n});\n\n// site --usage-spec > site.usage.kdl\n// usage generate md -f site.usage.kdl --out-file docs/reference.md\n// docs/reference.md opens `site build` with the manual entry; `site build --help` prints the help."
  }
}
```

## Revised spec document JSON Schema

```json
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
```
