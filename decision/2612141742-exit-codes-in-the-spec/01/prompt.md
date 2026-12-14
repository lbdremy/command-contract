# phax artifact decide --verdicts — spec `docs/specs/2612141742-exit-codes-in-the-spec.md`

You transcribe verdicts a person has already made. The person decided; you decide nothing, and you never second-guess a choice.

Never write a file, and never run a command that changes the repository. phax checks your answer against the verdicts, then writes and commits the artifact itself.

## 1. The verdicts

The person gave 3 verdicts, in the artifact's order: q-long-help, q-unlabelled, q-program-codes.

### q-long-help — Once the nodes carry a command's codes, does the Exit codes: list leave the command's texts?

- drop — The list leaves both `long_help` and `help_md` — abandons: The man page's per-command codes: usage 7.5.0 writes a command's codes there only as its text has them, so a command's own codes vanish from the man page.
- keep-both — The list stays in `long_help` and `help_md`, next to the nodes — abandons: A reference that states each code once: every Markdown entry shows the list, then the table.
- keep-long-help — The list leaves `help_md` and stays in `long_help` — abandons: One rule for every command: an entry without a manual entry still shows its codes twice in the Markdown reference, and one with a manual entry shows them once.

Rationale: The brief's purpose is to have the codes as data instead of prose. Keeping the list in either text puts the codes back as prose and shows them twice in the reference the README points readers to. The man page loss is a gap in usage's renderer, not in the spec. The terminal keeps the codes in `--help`, and the man page keeps the program's codes through the root's EXIT STATUS section.

Recommendation: drop
Chosen: drop — it follows the recommendation
Note: Correction to this option's stated loss: usage 7.5.0 does write a command's exit_code nodes in the man page, as an `Exit status:` list under the command (checked again on 2026-12-14, with no `Exit codes:` text in the command). Dropping the list loses nothing, in the Markdown reference or in the man page.

### q-unlabelled — Does a program that labels no code still get exit_code nodes under its commands, and with what meaning?

- none — No command nodes, matching the help, which has no Exit codes: block without labels — abandons: The codes as data for a program that never labelled them: its spec says nothing of what its commands answer beyond the program's codes.
- tag-names — Nodes whose meaning is the exit's tag name (`Unknown`), and an empty meaning for 0 and the verdicts — abandons: Meanings written for a reader: a tag is a name in code, and the spec would state codes that the program's `--help` does not.
- bare — Nodes with an empty meaning — abandons: A readable table: the Meaning column is blank for every code, and the codes still disagree with `--help`.

Rationale: Settled point 2 makes `exitCodesOf` the one source, and it gives nothing without labels. Writing nodes anyway means inventing meanings the program never wrote. A program that wants its codes in the reference labels them, which costs one record.

Recommendation: none
Chosen: other — a choice off the menu: it departs from the recommendation, and the note describes it
Note: Labels become required: defineProgram's signature asks for a label for 0 and for every code its commands declare, checked by the type checker (the run-time stop stays for code that bypasses the types). Every program then has its labels, and a program without them no longer exists, so every command gets its exit_code nodes. The package is not published yet, so no dependent breaks; phax already labels its codes. Also: usage 7.5.0 refuses an exit_code node with an empty description, so the bare option was not possible.

### q-program-codes — Where are the program's `refused` and `defect` codes written: once at the root, under each command, or left as the root's text?

- root-nodes — Two root `exit_code` nodes in place of the root's `after_long_help` text — abandons: Sorted per-command tables in the Markdown reference: usage copies the root codes in front of each command's own codes (2, 70, 0, 3), and a command that maps an error to the refused code shows 2 twice, with two meanings.
- per-command — Two more `exit_code` nodes in every command's block — abandons: Agreement between the help and the spec: the codes no longer come from `exitCodesOf` alone, and the `--help` block does not list them.
- keep-text — The root keeps its `after_long_help` text, with no root nodes — abandons: The program's codes as data: JSON readers get no root `exit_codes`, and the man page gets no EXIT STATUS section.

Rationale: Any command can answer `refused` and `defect`, and usage's root `exit_code` models exactly that: JSON keeps them separate from each command's codes, and the man page gains an EXIT STATUS section. The cost is how usage orders and repeats them in the Markdown tables. That is cosmetic and belongs to usage, whereas the other two options break settled point 2 or the purpose of the brief.

Recommendation: root-nodes
Chosen: root-nodes — it follows the recommendation
Note: Follow usage's API, which has both levels: the program's codes (refused, defect), which any command can answer, as exit_code nodes at the root; each command's own codes as exit_code nodes under it. Keeping the root's text would hide them: usage 7.5.0's Markdown reference does not render the root's after_long_help.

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

## The spec document (sidecar of `docs/specs/2612141742-exit-codes-in-the-spec.md`)

```json
{
  "$schema": "https://docs.phax.run/schemas/spec-document/0.32.0.json",
  "kind": "spec",
  "title": "A command's exit codes as exit_code nodes in the usage spec",
  "ground": [
    {
      "path": "docs/briefs/exit-codes-in-the-spec.md",
      "note": "The brief: what usage 7.5.0 does with exit_code nodes (checked 2026-12-14), the two settled points and the three open questions."
    },
    {
      "path": "src/internal/usage.ts",
      "note": "exitCodesText puts the Markdown list into a command's tail, which goes into both long_help and help_md (tailOf, longHelpOf, helpMdOf). exitsNode writes the root's refused and defect codes as an after_long_help text."
    },
    {
      "path": "src/internal/shapes.ts",
      "note": "declaredCodes gives 0 plus every code in exits and verdicts, in ascending order, each once. exitCodesOf adds the program's labels to them and gives nothing when the program has no exitLabels."
    },
    {
      "path": "src/adapters/commander.ts",
      "note": "exitCodesBlock: the Exit codes: block at the end of a command's --help, with the codes padded to the widest."
    },
    {
      "path": "src/contracts/command.ts",
      "note": "Program.exitLabels: when it is declared, a code a command declares without a label stops the program."
    },
    {
      "path": "src/internal/runner/run.ts",
      "note": "exitLabelMissing: the runner's check that every declared code is labelled when the program labels codes."
    },
    {
      "path": "src/internal/conformance/cases.ts",
      "note": "usage.program-exits pins the root's after_long_help. usage.manual-entry pins the Exit codes: list in long_help and help_md (manualTail). exits.refused-shared lets a command map an error to the refused code."
    },
    {
      "path": "README.md",
      "note": "\"A command's texts\" says the reference follows the manual entry with the exit codes, then with the topics."
    },
    {
      "path": "docs/roadmap.md",
      "note": "exit-codes-in-the-spec is the open item under \"Now\". first-release comes after it, so the package is not yet released."
    }
  ],
  "context": "A program can label its exit codes with `exitLabels`. Every command then gets two things. Its `--help` ends with an `Exit codes:` block that lists 0 and every code from the command's `exits` and `verdicts`, each with its label. Its usage-spec node gets the same codes as a Markdown list (``- `0` the site was built``). Since `manual-entry`, that list sits in two properties: at the end of `long_help`, and, when the command declares a manual entry, in `help_md` after the entry and before the topics. A program with no labels gets neither the block nor the list. When labels are declared, a declared code with no label stops the program.\n\nThe root of the spec states the program's own codes, `refused` and `defect`, in an `after_long_help` text that every program gets, labelled or not:\n\n    after_long_help \"Exit codes:\\n  2  refused: an unknown command, an undeclared argument or option, an input that does not decode\\n  70  defect: what no command declared, a bug\"\n\nusage 7.5.0 reads an `exit_code <code> \"<meaning>\"` node under a command and at the root. As checked on 2026-12-14:\n- `usage generate md` renders a command's nodes as a `### Exit Status` table (Code, Meaning) inside its entry. It renders root nodes as an `## Exit Status` table of their own, and also copies them into every command's table, ahead of the command's own codes and unsorted: a command with 0 and 3 under a root with 2 and 70 shows 2, 70, 0, 3.\n- `usage generate json` keeps the root's `exit_codes` separate from each command's.\n- The man page writes the root's codes as an `EXIT STATUS` section, but a command's codes only as its text has them.\n- A command whose text holds the list and which also has nodes shows its codes twice in the Markdown reference.",
  "problem": "In the usage spec, a command's exit codes are prose inside a text. A tool reading the spec cannot get them as data. `usage generate json` has no `exit_codes` for the command, and the Markdown reference shows a bullet list in the entry's text where usage would render an Exit Status table. The program's own codes, `refused` and `defect`, have the same problem: they are a pre-formatted text at the root that no tool can read as codes. Writing nodes alongside the list does not fix this, because the Markdown reference then shows each code twice. The spec has to move the codes from prose into nodes.",
  "productGoal": {
    "statement": "The usage spec carries every exit code as an `exit_code` node. A command's labelled codes go in the command's block. The program's `refused` and `defect` codes go at the root. A reader of the spec, whether usage's Markdown generator, its JSON or any other tool, gets the codes as data, and the reference shows each command's codes once, as its Exit Status table. The terminal's `--help` does not change.",
    "guidingRule": "In the usage spec, an exit code is an exit_code node, never a line of prose."
  },
  "terminology": [
    {
      "term": "exit_code node",
      "definition": "usage's KDL node `exit_code <code> \"<meaning>\"`: an integer and a quoted meaning. It sits as a child of a `cmd` block or at the root of the spec."
    },
    {
      "term": "labelled program",
      "definition": "A program that declares `exitLabels`. Every code its commands declare then has a label, or the program stops."
    },
    {
      "term": "a command's codes",
      "definition": "0, then every code in the command's `exits` and `verdicts`, in ascending order, each once, each with the program's label. This is what `exitCodesOf` gives, and the one source for both the help and the spec."
    },
    {
      "term": "the program's codes",
      "definition": "The `refused` and `defect` codes of the program's `exits`. Any command can answer them, and the runner owns them."
    },
    {
      "term": "the Exit codes: list",
      "definition": "The Markdown list (``Exit codes:`` then ``- `<code>` <label>`` lines) that the usage spec appends today to a command's `long_help` and `help_md`."
    },
    {
      "term": "the Exit codes: block",
      "definition": "The plain-text block at the end of a command's `--help` (`Exit codes:` then `  <code>  <label>` lines)."
    }
  ],
  "requirements": [
    {
      "id": "command-nodes",
      "title": "A labelled program's command codes as nodes",
      "pattern": "optional",
      "statement": "WHERE the program labels its codes, THE usage spec SHALL write, in each command's block, one `exit_code <code> \"<label>\"` node for each of the command's codes, in ascending order, each once, with the label written as a KDL string the way the spec's other strings are written."
    },
    {
      "id": "unlabelled",
      "title": "No command nodes without labels",
      "pattern": "unwanted",
      "statement": "IF the program declares no `exitLabels` THEN the usage spec SHALL write no `exit_code` node in any command's block."
    },
    {
      "id": "no-group-nodes",
      "title": "Only commands carry command codes",
      "pattern": "ubiquitous",
      "statement": "The usage spec SHALL write no `exit_code` node in a group's block or in the help command's tree."
    },
    {
      "id": "list-leaves",
      "title": "The list leaves the texts",
      "pattern": "ubiquitous",
      "statement": "The usage spec SHALL write no Exit codes: list in a command's `long_help` or `help_md`. The command's help, its manual entry and its topics stay exactly as they would be for a program that labels no code."
    },
    {
      "id": "root-nodes",
      "title": "The program's codes at the root",
      "pattern": "ubiquitous",
      "statement": "The usage spec SHALL write the program's codes as two root `exit_code` nodes before its first command: first `refused`, meaning `refused: an unknown command, an undeclared argument or option, an input that does not decode`, then `defect`, meaning `defect: what no command declared, a bug`. It does this whether or not the program labels its codes."
    },
    {
      "id": "root-text-leaves",
      "title": "The root's exits text leaves",
      "pattern": "ubiquitous",
      "statement": "The usage spec SHALL write no root `after_long_help` that lists the program's codes."
    },
    {
      "id": "help-unchanged",
      "title": "--help keeps its block",
      "pattern": "event",
      "statement": "WHEN a command of a labelled program is called with `--help`, THE runner SHALL end its help with the Exit codes: block, byte for byte as it does today."
    },
    {
      "id": "one-source",
      "title": "Help and spec agree",
      "pattern": "ubiquitous",
      "statement": "For every command, the `exit_code` nodes the usage spec writes and the Exit codes: block its `--help` prints SHALL list the same codes, with the same labels, in the same order."
    }
  ],
  "surface": [
    {
      "surface": "file: the usage spec (`<program> --usage-spec`), a command's block",
      "summary": "A labelled program's usage spec gives each command's exit codes as `exit_code` nodes, which usage renders as the entry's Exit Status table, and its long help no longer repeats them as a list.",
      "binding": "normative",
      "before": "cmd build help=\"Build the site\" long_help=\"Builds every page into out/.\\n\\nExit codes:\\n\\n- `0` the site was built\\n- `3` a link is broken\" {\n    flag --json help=\"Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines\"\n    flag --json-schema help=\"Print this command's contracts as JSON Schema, and run nothing\"\n}",
      "after": "cmd build help=\"Build the site\" long_help=\"Builds every page into out/.\" {\n    flag --json help=\"Answer in JSON. The output goes on stdout, and messages go on stderr as JSON lines\"\n    flag --json-schema help=\"Print this command's contracts as JSON Schema, and run nothing\"\n    exit_code 0 \"the site was built\"\n    exit_code 3 \"a link is broken\"\n}"
    },
    {
      "surface": "file: the usage spec (`<program> --usage-spec`), the root",
      "summary": "Every program's usage spec gives its refused and defect codes as root `exit_code` nodes, which usage renders as the reference's Exit Status section.",
      "binding": "normative",
      "before": "version \"1.0.0\"\nafter_long_help \"Exit codes:\\n  2  refused: an unknown command, an undeclared argument or option, an input that does not decode\\n  70  defect: what no command declared, a bug\"\nflag --usage-spec hide=#true",
      "after": "version \"1.0.0\"\nexit_code 2 \"refused: an unknown command, an undeclared argument or option, an input that does not decode\"\nexit_code 70 \"defect: what no command declared, a bug\"\nflag --usage-spec hide=#true"
    },
    {
      "surface": "cli: <program> <command> --help",
      "summary": "A command's help at the terminal still ends with its Exit codes: block, unchanged.",
      "binding": "normative",
      "before": "$ site build --help\n...\nExit codes:\n  0  the site was built\n  3  a link is broken",
      "after": "$ site build --help\n...\nExit codes:\n  0  the site was built\n  3  a link is broken"
    },
    {
      "surface": "file: the reference generated by `usage generate md`",
      "summary": "The generated reference shows a command's exit codes once, as its Exit Status table, and shows the program's own codes in a table at the top.",
      "binding": "indicative",
      "before": "## `site build`\n\nBuilds every page into out/.\n\nExit codes:\n\n- `0` the site was built\n- `3` a link is broken",
      "after": "## `site build`\n\nBuilds every page into out/.\n\n### Exit Status\n\n| Code | Meaning |\n| ---- | ------- |\n| 2 | refused: an unknown command, an undeclared argument or option, an input that does not decode |\n| 70 | defect: what no command declared, a bug |\n| 0 | the site was built |\n| 3 | a link is broken |"
    }
  ],
  "nonGoals": [
    "The text of a manual entry (`manual-entry`): only the list that follows it in `help_md` changes.",
    "The variables a command reads, which are already written as `env` nodes.",
    "How usage renders the nodes: the order of the root codes it copies into each command's table, and the man page's handling of a command's own codes, belong to usage.",
    "Which codes a command declares, or how they are labelled: `declaredCodes`, `exitCodesOf` and the runner's check for a missing label stay as they are.",
    "Labelling the program's `refused` and `defect` codes through `exitLabels`: their meanings stay the library's sentences.",
    "Exit codes on a group: a group declares none.",
    "`usageSpec` refusing what the runner refuses (a separate roadmap item)."
  ],
  "acceptanceCriteria": [
    {
      "id": "ac-command-nodes",
      "name": "A labelled command writes its codes as nodes",
      "given": "a program with `exitLabels: { 0: \"the site was built\", 3: \"a link is broken\" }` and a command `build` with `exits: { BrokenLink: 3 }`",
      "when": "`<program> --usage-spec` runs",
      "then": "it exits 0, and `build`'s block holds `exit_code 0 \"the site was built\"` then `exit_code 3 \"a link is broken\"`, and no other `exit_code` node",
      "refs": [
        "command-nodes"
      ]
    },
    {
      "id": "ac-codes-once-ascending",
      "name": "Exits and verdicts, ascending, each once",
      "given": "a labelled program whose command declares two exits that share code 5 and a verdict code 4",
      "when": "`<program> --usage-spec` runs",
      "then": "the command's block holds exactly `exit_code 0 …`, `exit_code 4 …` and `exit_code 5 …`, in that order, each once",
      "refs": [
        "command-nodes"
      ]
    },
    {
      "id": "ac-label-quoted",
      "name": "A label is a KDL string",
      "given": "a labelled program whose label for 0 contains a double quote, a backslash and a newline",
      "when": "`<program> --usage-spec` runs",
      "then": "the command's `exit_code 0` node carries the label escaped as the spec escapes its other strings (`\\\"`, `\\\\`, `\\n`)",
      "refs": [
        "command-nodes"
      ]
    },
    {
      "id": "ac-unlabelled",
      "name": "No labels, no command nodes",
      "given": "a program that declares no `exitLabels` and has a command with `exits: { Unknown: 3 }`",
      "when": "`<program> --usage-spec` runs",
      "then": "no command's block holds an `exit_code` node",
      "refs": [
        "unlabelled"
      ]
    },
    {
      "id": "ac-groups-and-help-tree",
      "name": "Groups and the help tree carry no nodes",
      "given": "a labelled program with `helpCommand: true`, a group `site` holding `build`, and `build` declaring a topic",
      "when": "`<program> --usage-spec` runs",
      "then": "the `site` block's own children and the `cmd help` tree hold no `exit_code` node, while `build`'s block does",
      "refs": [
        "no-group-nodes"
      ]
    },
    {
      "id": "ac-texts-without-list",
      "name": "The list leaves long_help and help_md",
      "given": "a labelled program whose command `build` has help \"Builds the site.\", manual entry \"Writes the site.\" and topic `links` (\"Every link is followed.\")",
      "when": "`<program> --usage-spec` runs",
      "then": "`build`'s line carries `long_help=\"Builds the site.\\n\\n### links\\n\\nEvery link is followed.\"` and `help_md=\"Writes the site.\\n\\n### links\\n\\nEvery link is followed.\"`, and neither contains `Exit codes:`",
      "refs": [
        "list-leaves"
      ]
    },
    {
      "id": "ac-no-tail-no-long-help",
      "name": "A command with nothing after its help gets no long_help",
      "given": "a labelled program whose command has a summary but no help, no manual entry and no topic",
      "when": "`<program> --usage-spec` runs",
      "then": "the command's line carries `help=\"<summary>\"` and no `long_help` or `help_md` property, exactly as for the same program without `exitLabels`",
      "refs": [
        "list-leaves"
      ]
    },
    {
      "id": "ac-root-nodes",
      "name": "The program's codes at the root",
      "given": "a program with `exits: { refused: 2, defect: 70 }`, once with `exitLabels` and once without",
      "when": "`<program> --usage-spec` runs",
      "then": "in both specs the root holds `exit_code 2 \"refused: an unknown command, an undeclared argument or option, an input that does not decode\"` followed by `exit_code 70 \"defect: what no command declared, a bug\"`, both before the first `cmd` line",
      "refs": [
        "root-nodes"
      ]
    },
    {
      "id": "ac-no-root-text",
      "name": "No exits text at the root",
      "given": "any program",
      "when": "`<program> --usage-spec` runs",
      "then": "no root line starts with `after_long_help` and lists the program's codes",
      "refs": [
        "root-text-leaves"
      ]
    },
    {
      "id": "ac-help-unchanged",
      "name": "--help keeps its block",
      "given": "a program with `exitLabels: { 0: \"the site was built\", 3: \"a link is broken\" }` and a command `build` with `exits: { BrokenLink: 3 }`",
      "when": "`<program> build --help` runs",
      "then": "it exits 0, and its help contains `Exit codes:\\n  0  the site was built\\n  3  a link is broken`, as it did before the change",
      "refs": [
        "help-unchanged"
      ]
    },
    {
      "id": "ac-help-and-spec-agree",
      "name": "Help and spec list the same codes",
      "given": "a labelled program with several commands that declare different exits and verdicts",
      "when": "each command's `--help` and the program's `--usage-spec` run",
      "then": "for each command, the pairs (code, label) read from its `exit_code` nodes equal, in order, the pairs read from its Exit codes: block",
      "refs": [
        "one-source"
      ]
    }
  ],
  "openQuestions": [
    {
      "id": "q-long-help",
      "question": "Once the nodes carry a command's codes, does the Exit codes: list leave the command's texts?",
      "options": [
        {
          "id": "drop",
          "label": "The list leaves both `long_help` and `help_md`",
          "abandons": "The man page's per-command codes: usage 7.5.0 writes a command's codes there only as its text has them, so a command's own codes vanish from the man page."
        },
        {
          "id": "keep-both",
          "label": "The list stays in `long_help` and `help_md`, next to the nodes",
          "abandons": "A reference that states each code once: every Markdown entry shows the list, then the table."
        },
        {
          "id": "keep-long-help",
          "label": "The list leaves `help_md` and stays in `long_help`",
          "abandons": "One rule for every command: an entry without a manual entry still shows its codes twice in the Markdown reference, and one with a manual entry shows them once."
        }
      ],
      "recommendation": "drop",
      "rationale": "The brief's purpose is to have the codes as data instead of prose. Keeping the list in either text puts the codes back as prose and shows them twice in the reference the README points readers to. The man page loss is a gap in usage's renderer, not in the spec. The terminal keeps the codes in `--help`, and the man page keeps the program's codes through the root's EXIT STATUS section."
    },
    {
      "id": "q-unlabelled",
      "question": "Does a program that labels no code still get exit_code nodes under its commands, and with what meaning?",
      "options": [
        {
          "id": "none",
          "label": "No command nodes, matching the help, which has no Exit codes: block without labels",
          "abandons": "The codes as data for a program that never labelled them: its spec says nothing of what its commands answer beyond the program's codes."
        },
        {
          "id": "tag-names",
          "label": "Nodes whose meaning is the exit's tag name (`Unknown`), and an empty meaning for 0 and the verdicts",
          "abandons": "Meanings written for a reader: a tag is a name in code, and the spec would state codes that the program's `--help` does not."
        },
        {
          "id": "bare",
          "label": "Nodes with an empty meaning",
          "abandons": "A readable table: the Meaning column is blank for every code, and the codes still disagree with `--help`."
        }
      ],
      "recommendation": "none",
      "rationale": "Settled point 2 makes `exitCodesOf` the one source, and it gives nothing without labels. Writing nodes anyway means inventing meanings the program never wrote. A program that wants its codes in the reference labels them, which costs one record."
    },
    {
      "id": "q-program-codes",
      "question": "Where are the program's `refused` and `defect` codes written: once at the root, under each command, or left as the root's text?",
      "options": [
        {
          "id": "root-nodes",
          "label": "Two root `exit_code` nodes in place of the root's `after_long_help` text",
          "abandons": "Sorted per-command tables in the Markdown reference: usage copies the root codes in front of each command's own codes (2, 70, 0, 3), and a command that maps an error to the refused code shows 2 twice, with two meanings."
        },
        {
          "id": "per-command",
          "label": "Two more `exit_code` nodes in every command's block",
          "abandons": "Agreement between the help and the spec: the codes no longer come from `exitCodesOf` alone, and the `--help` block does not list them."
        },
        {
          "id": "keep-text",
          "label": "The root keeps its `after_long_help` text, with no root nodes",
          "abandons": "The program's codes as data: JSON readers get no root `exit_codes`, and the man page gets no EXIT STATUS section."
        }
      ],
      "recommendation": "root-nodes",
      "rationale": "Any command can answer `refused` and `defect`, and usage's root `exit_code` models exactly that: JSON keeps them separate from each command's codes, and the man page gains an EXIT STATUS section. The cost is how usage orders and repeats them in the Markdown tables. That is cosmetic and belongs to usage, whereas the other two options break settled point 2 or the purpose of the brief."
    }
  ],
  "arbitratedQuestions": [],
  "planningNote": {
    "settled": [
      "`--help` keeps its Exit codes: block byte for byte. Only the usage spec changes.",
      "A command's codes and labels come from `exitCodesOf`, for both the nodes and the help's block.",
      "The node shape is the one usage 7.5.0 reads: `exit_code <code> \"<meaning>\"`, with the code as a bare integer and the meaning as a quoted KDL string.",
      "The requirements follow the recommended answers to the three open questions (drop, none, root-nodes). A different decision rewrites `list-leaves`, `unlabelled`, `root-nodes` and `root-text-leaves` before approval."
    ],
    "open": [
      "Where the `exit_code` nodes sit among a command's children (after its arguments is the sketch) and where the root nodes sit before the first command (where `after_long_help` stood is the sketch).",
      "The ids of the new conformance cases (for example `usage.command-exit-codes` and `usage.program-exit-codes`)."
    ],
    "constraints": [
      "The package is unreleased (`first-release` follows this item), so the conformance cases `usage.program-exits` and `usage.manual-entry`, which assert the root's text and the list in `long_help`/`help_md`, may be amended rather than kept. After the change, no case may assert the old list or text.",
      "The README's \"A command's texts\" paragraph, which says the reference follows the manual entry with the exit codes and then the topics, is rewritten in the same change.",
      "The roadmap item `exit-codes-in-the-spec` is ticked in the same change.",
      "`pnpm check:full` passes with no baseline entry added."
    ]
  },
  "docsPage": {
    "kind": "page",
    "page": "README.md, section \"A command's texts\"",
    "reader": "A program author who generates the reference with `usage generate md` and wants to know where each command's exit codes appear.",
    "example": "The reference opens `site build` with the manual entry, then its topics. When the program labels its codes (`exitLabels`), they appear as the entry's Exit Status table, after the program's own `refused` and `defect` codes, which usage lists first. `site build --help` still ends with its `Exit codes:` block."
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
