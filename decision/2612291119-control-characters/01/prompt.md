# Contract

# phax decide spec contract

Use this skill when you arbitrate the open questions of a spec with `phax artifact decide`, with
the operator in the session or alone.

This skill is phax's **contract** for deciding a spec: what a verdict holds and what phax checks,
whatever else you follow. How to decide well is the **doctrine**. The doctrine in force
defines the principle ids a verdict may cite, and this contract defines none.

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

For a decider, this means: a question whose chosen option's loss weakens a security boundary is
escalated to the person and never decided silently, whatever the doctrine in force says. With
the operator in the session, name the security loss before they choose. Alone, never choose such
an option yourself: escalate the question and say what the person must confirm. In verdicts mode
the person has already chosen, and you transcribe their choice.

## The questions

You are arbitrating the **open questions of a spec** (§9). Each question is
`{ id, question, options: [{ id, label, abandons }], recommendation, rationale }`: every
option names what it abandons, and `recommendation` is the `id` of one option. The spec
keeps two sections, **open** (`openQuestions`) and **arbitrated** (`arbitratedQuestions`);
a decided question moves from the first to the second with its verdict. Verdicts are data
(see *The verdict*); phax validates them and renders the Markdown. The framing questions
`F1`–`F5` come from decide's prompt, not from the doctrine.

## The three modes

- **interactive** — the operator decides everything, and you facilitate. When the operator
  ends the session, phax resumes it for the answer and checks it: only the questions presented
  move, the others stay as they were, `chosen` and `abandoned` name the question's options or
  the reserved `other`, every cited principle is an id of the loaded doctrine, and a departing
  verdict names what it revised. phax shows the body diff and writes nothing unless the
  operator accepts it.
- **headless** — the agent decides within the menu and escalates what is off-menu.
- **verdicts** — `phax artifact decide --verdicts`: not the agent-decides `headless` mode
  above. A person has already chosen, and the writer transcribes their choices. For each
  verdict it writes the advocate, the principles, the reversibility and, for a departure, the
  body revisions the choice implies and `revised`. A verdict that chooses the recommendation
  after a departing verdict restores it: the writer undoes that departure's body revisions and
  names the sections it restores in `revised` (`[]` when the departure revised nothing; either
  when the departure records no revised sections, as a hand-authored Decision block does). Any
  other verdict that follows has `revised: []`. phax sets `why` (the person's note, or the
  question's rationale when there is none), `by` and `at`. The writer never adds an option and
  never changes a choice. phax checks the writer's answer against the verdicts file before it
  writes anything.

In the headless modes a proposal is **recorded** (`escalate` or `note`), so a mode without
escalation defers the best move instead of losing it. Escalations are counted by the caller;
an arbiter that escalates everything is visible.

## The verdict

A decided question keeps its `id`, `question`, `options`, `recommendation` and
`rationale`, moves to `arbitratedQuestions`, and carries a `decided` verdict:

```json
{ "id": "Q1", "question": "…", "options": [ … ], "recommendation": "keep",
  "rationale": "…",
  "verdict": { "kind": "decided", "chosen": "keep", "abandoned": ["drop"],
    "why": "…", "advocate": "The strongest case for drop: …",
    "principles": ["<id>"],
    "reversibility": "cheap" | "costly" | "irreversible",
    "revised": [] },
  "history": [] }
```

- The choice: `chosen` is an option `id`, or the reserved `other`, implicit on every question
  and never listed among the options; `abandoned` is exactly the other listed option ids, so
  every listed option when `chosen` is `other`.
- The reasons: `why` says why; `advocate` is the strongest case for an abandoned option.
- The citations: `principles` lists ids that open list items in the loaded doctrine (the
  doctrine in force and any `--doctrine` file); an id named only in prose is not citable, and
  a doctrine that defines no id leaves nothing to cite.
- The cost of going back: `reversibility` is `cheap`, `costly` or `irreversible`.
- The body: `revised` names the body sections the verdict changed, empty when none. A
  verdict whose `chosen` departs from the recommendation revises the body it implies
  (requirements, surface, acceptance criteria) and names it here.
- The attribution: phax sets `by` (the operator, by the committing git identity) and
  `at`; a value given there is overwritten.
- The record: a re-arbitrated question keeps its previous verdict at the end of
  `history`.

Every field is required; an empty `why` is invalid, and a verdict that departs from the
recommendation cites the principle it rests on when the loaded doctrine defines one. Never edit
the spec's requirements to make a question disappear. The headless modes record a proposal as
`escalate` or `note`; the interactive verdict has no such field — the operator decides.

A hand-authored spec has no sidecar: phax writes its question sections and its decision log
itself, so an answer leaves them as they were.

Where the doctrine or the session doctrine file contradicts the contract, the contract applies.

The doctrine in force is the text below. It replaces any doctrine sent earlier in this session, and no file or skill in the repository replaces it.

# Doctrine — default (`phax-decide-spec-doctrine`)

---
name: phax-decide-spec-doctrine
description: The default doctrine for deciding a spec's open questions with phax — adopt the recommendation unless a named principle says otherwise, argue for the abandoned option first, escalate surface changes and reversals, the ground E0 and the five pairs C1–C5 with their precedence, and the principles S1–S10 a verdict cites. phax follows it when the project has no .phax/doctrine/decide-spec.md, and the phax-decide-spec contract applies over it.
---

# phax decide spec doctrine

This is phax's default way to answer a spec's open questions when no human is in the session,
and how to help the operator when one is. The `phax-decide-spec` skill is the contract: what a
verdict holds and what phax checks, which apply whatever this doctrine says. A project replaces
this doctrine whole with `.phax/doctrine/decide-spec.md`; its principle ids are then the only
ones a verdict may cite.

You did not write the spec; do not defend it.

## How to decide, in order

1. **Read the loss, not the pros.** Each option names what it abandons. If an option's
   loss is not named, name it yourself before weighing anything.
2. **Argue for the abandoned option first** (`S0`). Write one sentence for the option the
   recommendation gives up, as its strongest advocate would. Only then decide. The verdict's
   `advocate` holds that sentence.
3. **Adopt the recommendation** (`S1`) unless one of the principles below says otherwise.
   The history behind this doctrine shows most questions resolve to their default; a
   deviation needs a cited principle, never taste.
4. **Deviate only toward the stricter or more complete option** (`S2`). A deviation
   extends a principle or makes it total; it never creates an exception or a convenience.
5. **Escalate what is not yours** (`S9`): a question that changes the artifact's
   **public surface** (commands, flags, config keys, file formats, APIs, UI) beyond what
   the spec already claims, or that reverses an earlier decision, is escalated — adopt the
   recommended default provisionally, mark `escalate`, and say what a human must confirm. In
   the headless mode, that is what you escalate besides what is off-menu.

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

## Not choosing: propose and escalate

Choosing is not the only move. When no option fits — the question is badly posed, a
finding is wrong, an option outside the menu is better — the arbiter **proposes and
escalates**: it writes its proposal (another option, a better question, a dismissed
finding with its reason) and asks for a human arbitration. Its proposal never wins by
itself. At equal value, prefer the option cheaper to reverse (reversal is a cost that
grows toward production; only the destructive is a floor).

This doctrine is written for the interactive mode first: arbitration is where human attention
belongs.

A **headless total** mode is *later, not implemented*: no escalation; the agent decides; its
reservations and proposals are recorded as information for the reader; the one floor
is that a destructive decision stops instead of being taken. What the headless mode
escalates in practice will say whether this mode is wanted and with which floor.

---

# phax artifact decide --verdicts — spec `docs/specs/2612291119-control-characters.md`

You transcribe verdicts a person has already made. The person decided; you decide nothing, and you never second-guess a choice.

Never write a file, and never run a command that changes the repository. phax checks your answer against the verdicts, then writes and commits the artifact itself.

## 1. The verdicts

The person gave 6 verdicts, in the artifact's order: q-colour, q-json, q-document-stdout, q-document-file, q-crash, q-nested-styles.

### q-colour — What becomes of `Terminal.color`, now that colour sequences are removed from text?

- drop — The field leaves the contract, and a program writes no colours. — abandons: Coloured output, which 0.1.0 allows: a renderer that reads `terminal.color` stops type-checking, and its author has nothing to use instead.
- marked — A renderer marks the parts that are its own styling, and the runner cleans only the rest. — abandons: The guarantee itself: a program that marks a part holding a foreign value sends its escape sequences to the terminal, and the runner cannot tell.
- named-styles — A renderer names a style from a closed list, such as bold or red, and the runner writes the sequence around the cleaned text. — abandons: A small change: `render`, `notes` and error sentences need a styled form beside plain text, designed before any program has asked for it, while `adopt-in-phax` waits.

Rationale: The loss is acceptable because phax writes no colours and the README never offers them. Whether holdline reads the field was not checked. Dropping it leaves no way around the protection, and `named-styles` can be added later without weakening it. One cost to accept: the released case `program.root-help` types a literal as `Terminal` with `color`, so that line loses the field although the rule is that a released case is never edited. What the case checks stays the same.

Recommendation: drop
Chosen: other — a choice off the menu: it departs from the recommendation, and the note describes it
Note: Terminal.color stays. The values that render and notes receive are cleaned first, so what they return may hold colours written with any library; the runner lets only style sequences through, and removes them where the stream takes no colours. Every other text is cleaned whole. It abandons colours in progress, say and error sentences, and a render that rebuilds a sequence from a cleaned value can still style the text.

### q-json — With `--json`, are the control characters that JSON leaves raw (DEL, C1, bidirectional) written in their escaped form?

- escape — The runner writes them as `\u` escapes in the answer and the message lines. — abandons: The bytes of phax's `--json` answers that hold these characters: `adopt-in-phax` must list the difference, and a tool that compares or hashes raw answers sees one.
- raw — The JSON stays as it is today. — abandons: The protection of a person who reads `--json` in a terminal: a raw U+009B starts an escape sequence there, on terminals that act on C1 controls, exactly as in text.

Rationale: A parser reads the same value, so only the bytes of rare answers change, and one line in phax's release notes covers it. It also makes `--json` the call that is both safe and exact, which matters because JSON printed without `--json` loses the characters.

Recommendation: escape
Chosen: escape — it follows the recommendation
Note: In all the JSON the runner writes, with or without --json, so that the value stays exact and the terminal shows harmless text.

### q-document-stdout — Is a document written on stdout cleaned? The contract says today that its bytes go out as they are in both modes, while phax's fix cleans every write without `--json`.

- clean-text — Cleaned without `--json`, exact with it. — abandons: The same bytes from `tool export > file` and `tool export --out file`: a document that holds these characters is changed silently by a redirection.
- exact — Exact in both modes, as the contract says today. — abandons: The protection for every command that answers a document: foreign text in it drives the terminal, and phax loses what it has today.
- clean-both — Cleaned in both modes. — abandons: Any exact document on stdout: a program that reads one through `--json` gets a changed document, whose digest no longer matches.

Rationale: It keeps the rule that text is always safe and matches phax. The loss touches only documents that hold these characters, and `--json` and `--out` both give the exact bytes. It leaves one gap: a document shown on a terminal with `--json` is not cleaned, because the runner cannot escape bytes whose format it does not know.

Recommendation: clean-text
Chosen: other — a choice off the menu: it departs from the recommendation, and the note describes it
Note: Cleaned when stdout is a terminal, exact when it is redirected or piped, with or without --json, as ls does with file names. It abandons the protection when another program prints the piped document as it is.

### q-document-file — Does a document written with `--out <path>` stay as the command gave it?

- exact — The file holds the document's bytes unchanged. — abandons: Protection when the file is later shown in a terminal, with `cat` for example.
- clean — The file is cleaned like text. — abandons: The document's integrity: the file differs from what the command answered, with no way left to get the exact bytes in a file from the runner.

Rationale: A file is not a terminal, and what shows it later is another program's concern. The written-file record states the digest of the document, so the bytes must be the command's.

Recommendation: exact
Chosen: exact — it follows the recommendation
Note: A file is not a terminal, and its bytes must be the ones the command gave.

### q-crash — Does the package offer a function that writes the line for an error that reaches a program's main, as phax's `writeDefect` does?

- offer — The runner's entry exports the function, and the program calls it in its own catch. — abandons: A smaller public surface: the package takes on one more function to keep stable, for errors that happen outside its runner.
- each-program — Each program writes that line itself. — abandons: The protection on that path: each program must remember to clean the error's text, and one that lets Node print the error does not clean it.

Rationale: The settled reason for cleaning in the runner applies here too: a protection each program must remember is one a program will forget. phax also needs the function to delete its own copy. A program must still call it, so the README's example should show it.

Recommendation: offer
Chosen: offer — it follows the recommendation
Note: A protection that each program must write itself is one a program forgets, as holdline does today.

### q-nested-styles — May a styled piece hold another styled piece, such as a bold red word or a red word inside a dim sentence?

- nest — It may, and the outer style resumes when the inner piece ends. — abandons: The simplest rule for a runner in another language: it must remember the styles around a piece, since one sequence ends both bold and dim.
- flat — A style takes plain text only, and the types refuse a styled piece inside another. — abandons: Two styles on one piece: bold red cannot be written, and a program has no way around it.

Rationale: Bold with a colour is a common way to mark an error. The cost falls on the runner once, and a conformance case holds it, while the limit of `flat` would fall on every program. The body is written on `nest`.

Recommendation: nest
Chosen: other — a choice off the menu: it departs from the recommendation, and the note describes it
Note: Moot: the package offers no style functions. The program's own library combines styles.

## 2. Each verdict

For each verdict above, write:

- chosen: the option the person chose, exactly;
- abandoned: every other listed option;
- advocate: the strongest case for an abandoned option;
- principles: the doctrine principle ids the verdict rests on, only ids the doctrine above defines (C1, C2, C3, C4, C5, E0, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10);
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

## The spec document (sidecar of `docs/specs/2612291119-control-characters.md`)

```json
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
      "note": "Every write goes through `out` and `err` of the Io: help, version, topics, contracts, usage spec, answers, notes, progress, say, refusals, error sentences, defects. Help is written as text even when the call has --json. The answer is encoded with the output contract, then decoded back for `render`, `notes`, `verdicts` and `handsOver`. A document is never encoded, so `notes` beside one receives the value as it is, and its bytes go to stdout as the command gave them, after they are decoded as UTF-8."
    },
    {
      "path": "src/internal/messages.ts",
      "note": "The JSON the runner encodes, the answer and the five message lines, is JSON.stringify's: it escapes the C0 controls only."
    },
    {
      "path": "src/index.ts",
      "note": "The contract's entry exports `encodedText` and `messages`, the functions that write that JSON, and the types `Io` and `Terminal`."
    },
    {
      "path": "src/internal/usage.ts",
      "note": "The usage spec escapes the C0 controls and DEL in its strings, and writes the C1 and bidirectional controls raw."
    },
    {
      "path": "src/contracts/command.ts",
      "note": "Terminal has `columns` and `color`, and `render` and `notes` are handed the same one. Document says its bytes go to stdout as they are, in both modes."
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
      "note": "The released cases. They hand the suite's in-memory Io a `Terminal`, never an `Io` of their own, and none holds a control character in a text, an answer or a document."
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
  "context": "The runner writes everything a program says: help, refusals, notes, progress, answers, error sentences and defects. All of it goes to stdout or stderr as the program gave it.\n\nOn 0.1.0, a command that answers the text `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe`, or fails with it, writes its four control characters unchanged on stdout or stderr. With `--json`, JSON's own escaping covers `\\u001b` only, and the other three are written raw. The same is true of the JSON printed without `--json`: the answer of a command without `render`, the record of `--out` and the contracts of `--json-schema`.\n\nA command can also answer a document. Its bytes go to stdout as they are, with or without `--json`, or to a file with `--out <path>`.\n\n`render` and `notes` turn the answer into text. They are handed the terminal's width and a `color` field, and write their own escape sequences if they want colours. The field is read from stdout alone, although notes go to stderr, so `tool 2> log` run in a terminal says that colours are fine for the log too. The package itself writes no colour. Checked on 2026-12-29, neither holdline nor phax reads the field in a command or writes a colour.\n\nA program hands the runner an `Io`, usually from `processIo`. holdline hands one whose `out` is its `err`, to write its help on stderr.\n\nphax, where this library comes from, fixed this in its own copy on 2026-12-24. That copy removes the characters from every write of a call without `--json`, documents included, and from the line that a crash leaves on stderr. The package was taken out of phax on 2026-12-11, so it does not have the fix. holdline has run on 0.1.0 since 2026-12-29, and prints its own crash line without cleaning it.",
  "problem": "A command often shows text its author did not write, such as a commit message, a file name or the answer of an AI agent. When that text holds escape sequences, the terminal obeys them. They can erase a line already written, recolour a warning so that nobody sees it, or write to the clipboard on terminals that allow it. Bidirectional controls can show a command in another order than the one it runs in.\n\nA program on 0.1.0 has no protection, and its author has no sign that it is missing. phax would lose its own protection by moving to the package.\n\nRemoving every sequence from what `render` returns would also remove the colours that `terminal.color` invites a program to write. In a finished string, the runner cannot tell the author's colour from one that a value brought with it. It can only clean the value before the author's code receives it.",
  "productGoal": {
    "statement": "A person can read what any program built on the package shows, and nothing in it drives their terminal. The runner sanitizes completely by default, and the program's author does nothing to get this. The one exception is colours in `render` and `notes`, written with any library the author likes, and it does not extend to the values these two receive, which are cleaned first. Every runner that passes the conformance suite gives the same output.",
    "guidingRule": "The runner sanitizes everything by default, and a colour on the screen comes from the program's own code, never from a value it shows."
  },
  "terminology": [
    {
      "term": "control character",
      "definition": "A character of the set phax removes at commit 6f20509, by code unit: U+0000 to U+001F except U+0009 (tab) and U+000A (newline); U+007F to U+009F; U+061C, U+200E and U+200F; U+202A to U+202E; U+2066 to U+2069. Carriage return is one of them."
    },
    {
      "term": "cleaned",
      "definition": "With its control characters removed and nothing in their place. The rest of a sequence stays: `\\u001b[31m` leaves `[31m`."
    },
    {
      "term": "style sequence",
      "definition": "U+001B, `[`, any number of digits, semicolons and colons, then `m` (SGR), read in the text as the hook returned it. It sets colours and styles, and nothing else."
    },
    {
      "term": "rendered text",
      "definition": "What `render` or `notes` returns."
    },
    {
      "term": "text",
      "definition": "Everything the runner writes on stdout or stderr that is neither its JSON nor a document: help, version, topics, the usage spec, rendered text, progress, refusals, error sentences and defects."
    },
    {
      "term": "the runner's JSON",
      "definition": "What the runner itself writes as JSON, with or without `--json`: a command's answer in its encoded form, the record of `--out`, the contracts of `--json-schema`, and the message lines of stderr."
    },
    {
      "term": "escaped form",
      "definition": "A control character written inside a JSON string so that a parser reads the original: the C0 controls as today, any other as `\\u` and four lower-case hexadecimal digits, `\\u009b` for U+009B."
    },
    {
      "term": "document",
      "definition": "The bytes a command answers through its `document` hook, written on stdout (`--out -` is stdout), or in a file with `--out <path>`."
    },
    {
      "term": "uncleanable answer",
      "definition": "An answer the runner cannot be sure to have cleaned: a value beside a document or without an output contract, neither of which is encoded (an answer of nothing is not one, since it holds no text); an encoded form with anything else in it than strings, numbers, booleans, null, undefined, arrays and plain objects; or a cleaned form in which two keys collide or which the output contract does not decode."
    },
    {
      "term": "takes colours",
      "definition": "Said of a stream that is a terminal while NO_COLOR is unset. An empty NO_COLOR counts as set, as today."
    }
  ],
  "requirements": [
    {
      "id": "text-cleaned",
      "title": "Text is cleaned whole",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL remove every control character from every text but a rendered text, whatever the call's options and wherever the stream leads."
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
      "id": "input-cleaned",
      "title": "render and notes receive a cleaned answer",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL hand `render` and `notes` the answer decoded from its encoded form with the control characters removed from every string and every object key in it, at any depth."
    },
    {
      "id": "values-exact",
      "title": "Everything else receives the exact value",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL hand every hook other than `render` and `notes`, `run`, `verdicts`, `handsOver` and `texts` among them, its value with any control character still in it."
    },
    {
      "id": "uncleanable",
      "title": "An uncleanable answer has no colours",
      "pattern": "unwanted",
      "statement": "IF an answer is uncleanable THEN the runner SHALL hand `render` and `notes` its exact value and write what they return as it does on a stream that does not take colours."
    },
    {
      "id": "colours-kept",
      "title": "The program's colours reach the terminal",
      "pattern": "state",
      "statement": "WHILE a stream takes colours, THE runner SHALL keep the style sequences of a rendered text it writes there and remove every other control character, a U+001B that starts no style sequence included."
    },
    {
      "id": "colours-dropped",
      "title": "Elsewhere the same text is plain",
      "pattern": "state",
      "statement": "WHILE a stream does not take colours, THE runner SHALL remove from a rendered text it writes there each style sequence whole and every other control character."
    },
    {
      "id": "note-lines",
      "title": "A note line holds no colour",
      "pattern": "event",
      "statement": "WHEN the runner writes a `note` line, THE runner SHALL leave out of its text each style sequence whole."
    },
    {
      "id": "colour-told",
      "title": "Each hook is told of its own stream",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL say in `terminal.color` whether stdout takes colours when it calls `render`, and whether stderr does when it calls `notes`."
    },
    {
      "id": "per-stream",
      "title": "Each stream decides for itself",
      "pattern": "ubiquitous",
      "statement": "The runner SHALL decide on colours, and on cleaning a document, from what the `Io` says of the very stream it writes to."
    },
    {
      "id": "streams-read",
      "title": "processIo reads each stream",
      "pattern": "ubiquitous",
      "statement": "`processIo` SHALL say of stdout and of stderr, each read on its own, whether it is a terminal and whether it takes colours."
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
      "id": "crash-line",
      "title": "A crash outside the runner is cleaned",
      "pattern": "event",
      "statement": "WHEN a program hands the package an error that reached its main, THE package SHALL write the error's defect text on stderr with its control characters removed."
    },
    {
      "id": "conformance",
      "title": "The suite holds every runner to it",
      "pattern": "unwanted",
      "statement": "IF a runner breaks a rule of this spec on text, colours, JSON or documents THEN the conformance suite SHALL report a failed case for that runner."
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
      "surface": "package: render and notes of a command",
      "summary": "A command can colour its answer and its notes with any library, or with Node's own `styleText`, and the values it receives there are already cleaned.",
      "binding": "normative",
      "before": "// finding.message may hold \"\\u001b[32mall good\", and it reaches the terminal.\nrender: (finding) => `blocking: ${finding.message}`,",
      "after": "import { styleText } from \"node:util\";\n\n// finding.message is \"[32mall good\" here, and still exact in run and in --json.\nrender: (finding) => `${styleText(\"red\", \"blocking\")}: ${finding.message}`,"
    },
    {
      "surface": "cli: <program> <command> (a command that colours its answer)",
      "summary": "You see a program's colours on a terminal, plain text in a pipe or with NO_COLOR, and never a colour that came from a value.",
      "binding": "normative",
      "before": null,
      "after": "# On a terminal. U+001B is shown here as \\u001b.\n$ tool check\n\\u001b[31mblocking\\u001b[39m: no tests\n$ tool check | cat\nblocking: no tests\n$ NO_COLOR=1 tool check\nblocking: no tests\n$ tool check --json\n{\n  \"message\": \"no tests\"\n}\n\n# The message is now \"\\u001b[32mall good\".\n$ tool check\n\\u001b[31mblocking\\u001b[39m: [32mall good"
    },
    {
      "surface": "package: terminal.color in notes",
      "summary": "In `notes`, `terminal.color` now speaks of stderr, where the notes are written, and no longer of stdout.",
      "binding": "normative",
      "before": "// tool check 2> log, run in a terminal\nnotes: (value, terminal) => String(terminal.color), // true",
      "after": "// tool check 2> log, run in a terminal\nnotes: (value, terminal) => String(terminal.color), // false"
    },
    {
      "surface": "package: Io",
      "summary": "An `Io` you build yourself says of each output stream whether it is a terminal and whether it takes colours, and `out` can still be `err`.",
      "binding": "indicative",
      "before": "interface Io {\n  // ...\n  readonly terminal: Terminal;\n  readonly out: (text: string) => Effect.Effect<void>;\n  readonly err: (text: string) => Effect.Effect<void>;\n}",
      "after": "interface Output {\n  readonly write: (text: string) => Effect.Effect<void>;\n  readonly isTerminal: boolean;\n  readonly color: boolean;\n}\n\ninterface Io {\n  // ...\n  readonly columns: number;\n  readonly out: Output;\n  readonly err: Output;\n}\n\n// Help on stderr, with what is known of stderr:\nconst io = processIo(process);\nrunner.run(program, { ...io, out: io.err });"
    },
    {
      "surface": "cli: <program> <command> (a JSON answer, message or contract)",
      "summary": "All the JSON a program prints, with or without `--json`, is safe to read in a terminal, and a parser still reads the same value from it.",
      "binding": "normative",
      "before": "# U+009B, U+202E and U+007F are in the output raw, shown here as <U+...>.\n$ tool show --json\n{\n  \"text\": \"a\\u001b[2Kb<U+009B>c<U+202E>d<U+007F>e\"\n}",
      "after": "$ tool show --json\n{\n  \"text\": \"a\\u001b[2Kb\\u009bc\\u202ed\\u007fe\"\n}"
    },
    {
      "surface": "package: encodedText and messages",
      "summary": "A program that writes JSON with `encodedText` or `messages` gets the control characters escaped, so its JSON is safe to print and parses to the same value.",
      "binding": "normative",
      "before": "messages.note(\"a\\u009bb\");\n// {\"kind\":\"note\",\"text\":\"a<U+009B>b\"}     U+009B is raw",
      "after": "messages.note(\"a\\u009bb\");\n// {\"kind\":\"note\",\"text\":\"a\\u009bb\"}       U+009B is written as six characters"
    },
    {
      "surface": "cli: <program> <command> (a command that answers a document)",
      "summary": "A document printed on your terminal is cleaned, and it keeps its exact bytes when you redirect it, pipe it or write it with `--out <path>`.",
      "binding": "normative",
      "before": "# The document holds U+009B, shown here as <U+009B>.\n$ tool export\nname: a<U+009B>b",
      "after": "$ tool export\nname: ab\n$ tool export --json\nname: ab\n$ tool export > doc.txt         # doc.txt holds: name: a<U+009B>b\n$ tool export --out doc.txt     # doc.txt holds: name: a<U+009B>b"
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
      "summary": "The conformance suite tells you when your own runner lets a control character through or mishandles a colour.",
      "binding": "indicative",
      "before": null,
      "after": "New case ids, beside the released ones:\n  text.control-characters\n  json.control-characters\n  document.control-characters\n  colours.per-stream\n  colours.foreign-value"
    }
  ],
  "nonGoals": [
    "Colours in `progress`, `say`, the sentences of declared errors, help, topics, refusals and defects. The command hands one finished string there, and the runner cannot tell which part came from elsewhere, so the text is cleaned whole.",
    "Stopping a style that the program's own code rebuilds from a cleaned value, such as by decoding base64 in `render` or in the output contract, or takes from elsewhere than its value. Only style sequences pass, so the worst such text can do is style what is shown, which includes hiding it.",
    "Ending a style that a rendered text leaves open.",
    "Functions of the package that write colours, and any other way to turn colours on or off, such as a flag or FORCE_COLOR.",
    "Asking a program to check or clean its values before it shows them.",
    "The bytes a command writes to files of its own.",
    "What a program writes to the process itself, without the runner, other than through the crash function.",
    "What another program does with a piped document: `tool export | cat` shows it as it is.",
    "Text that imitates a line of the program: newline is kept, so a value can still hold a line that looks like a refusal or a note.",
    "Releasing the version that holds the change, and moving phax or holdline to it."
  ],
  "acceptanceCriteria": [
    {
      "id": "ac-answer",
      "name": "An answer is cleaned",
      "given": "a command whose answer holds `a\\u001b[2Kb\\u009bc\\u202ed\\u007fe` and whose render returns it",
      "when": "it is called without `--json`, with a stdout that takes colours and then one that is not a terminal",
      "then": "both times stdout is exactly `a[2Kbcde` and a newline, stderr is empty, and the call exits 0",
      "refs": [
        "input-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-whole-set",
      "name": "The whole set is removed, and nothing beside it",
      "given": "a command that hands `say` every code unit from U+0000 to U+FFFF, surrogates left out, each between two letters",
      "when": "it is called without `--json`",
      "then": "the code units missing from stdout are exactly those of the control character definition",
      "refs": [
        "text-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-all-writes",
      "name": "Every other text is cleaned whole",
      "given": "a program that puts `a\\u001b[2Kb\\u009bc\\u001b[31md\\u202e` in turn in a command's help, its summary, a topic, `progress`, `say`, an error's sentence and its `out` and `err` form, an error with no sentence, a defect, a guard refusal, a preflight refusal, the program's notice, the refusal hint and an unknown word of the call",
      "when": "each call is made without `--json` on streams that take colours, the help also with `--help --json`, and `<program> --usage-spec` is called",
      "then": "neither stdout nor stderr holds a control character, and each call exits with the code it exits with when the characters are absent",
      "refs": [
        "text-cleaned"
      ]
    },
    {
      "id": "ac-residue",
      "name": "Only the control character of a sequence goes from other text",
      "given": "a command that hands `say` the text `one\\r\\n\\u001b[31mtwo`",
      "when": "it is called without `--json` on a stdout that takes colours",
      "then": "stdout is `one\\n[31mtwo` and a newline",
      "refs": [
        "text-cleaned",
        "rest-kept"
      ]
    },
    {
      "id": "ac-default",
      "name": "A command written for 0.1.0 is protected as it is",
      "given": "the `greet` command of 0.1.0's README and a command whose render reads `terminal.color`, with no change to their source",
      "when": "they are type-checked, and `greet` is called with a name that holds `\\u001b[2K`",
      "then": "both type-check, and stdout shows the greeting with `[2K` and without U+001B",
      "refs": [
        "always-on",
        "colour-told"
      ]
    },
    {
      "id": "ac-input-depth",
      "name": "The input is cleaned at depth and in keys",
      "given": "a command whose answer holds U+009B in a string inside an array of objects and in a key of a record, and whose `render` and `notes` record what they receive",
      "when": "it is called without `--json`",
      "then": "both recorded the answer without U+009B in either place and otherwise equal, and the colours they return are kept on streams that take colours",
      "refs": [
        "input-cleaned",
        "colours-kept"
      ]
    },
    {
      "id": "ac-exact-values",
      "name": "The other hooks read the exact value",
      "given": "a command that takes an argument, answers it, exits 4 by a verdict that holds when the value contains U+009B, and records what `run` receives; the same with `handsOver`; and one that fails with an error holding the argument and records what its sentence receives",
      "when": "each is called without `--json` with an argument that holds U+009B",
      "then": "every recorded value holds U+009B, and the first two calls exit with the code picked from the exact value",
      "refs": [
        "values-exact"
      ]
    },
    {
      "id": "ac-colour-kept",
      "name": "The program's colour is kept on a terminal",
      "given": "a render that returns `\\u001b[31mblocking\\u001b[39m: ` then the message `no tests`, and one that returns `\\u001b[1;38:5:9mx\\u001b[m`",
      "when": "they are called without `--json` on a stdout that takes colours",
      "then": "stdout is exactly what each returned and a newline",
      "refs": [
        "colours-kept"
      ]
    },
    {
      "id": "ac-colour-dropped",
      "name": "Elsewhere the colour leaves no residue",
      "given": "a command whose render and notes both return `\\u001b[31mblocking\\u001b[39m: no tests`",
      "when": "it is called without `--json` on streams that are not terminals, then on terminals that do not take colours",
      "then": "each stream holds exactly `blocking: no tests` and a newline",
      "refs": [
        "colours-dropped"
      ]
    },
    {
      "id": "ac-colour-json",
      "name": "JSON holds no colour",
      "given": "a command that hands `\\u001b[31mblocking\\u001b[39m: no tests` to `render`, `notes`, `progress` and `say`, on streams that take colours",
      "when": "it is called with `--json`",
      "then": "stdout holds the encoded answer only, and the `text` of each `note` line parses to `blocking: no tests`",
      "refs": [
        "note-lines"
      ]
    },
    {
      "id": "ac-foreign",
      "name": "A value neither adds a colour nor ends one",
      "given": "a render that puts the message between `\\u001b[31m` and `\\u001b[39m`, and an answer whose message is `\\u001b[39m\\u001b[32mall good`",
      "when": "the command is called without `--json` on a stdout that takes colours",
      "then": "stdout is exactly `\\u001b[31m[39m[32mall good\\u001b[39m` and a newline",
      "refs": [
        "input-cleaned",
        "colours-kept"
      ]
    },
    {
      "id": "ac-allowlist",
      "name": "Nothing but style sequences passes",
      "given": "a render whose own code returns `a\\u001b[2Kb\\u001b[3Ac\\u009b31md\\u001b]52;c;eA==\\u0007e\\u001b\\u009b[31mf`",
      "when": "the command is called without `--json` on a stdout that takes colours",
      "then": "stdout is exactly `a[2Kb[3Ac31md]52;c;eA==e[31mf` and a newline",
      "refs": [
        "colours-kept"
      ]
    },
    {
      "id": "ac-notes-document",
      "name": "Notes beside a document have no colours",
      "given": "a command that answers a document, and whose notes return `\\u001b[31mwrote\\u001b[39m ` followed by a name from the value, which holds `\\u001b[32m` and U+009B",
      "when": "it is called without `--json` on streams that take colours",
      "then": "notes received the name exactly as answered, and stderr holds `wrote ` and the name with its style sequence and U+009B gone",
      "refs": [
        "uncleanable"
      ]
    },
    {
      "id": "ac-uncleanable",
      "name": "An answer that cannot be cleaned is still written",
      "given": "commands whose coloured render shows the answer, where in turn the output contract accepts only strings that hold U+009B, two keys differ by U+009B alone, the encoded form holds a `Uint8Array`, and the value is answered past the types with no output contract",
      "when": "each is called without `--json` on a stdout that takes colours",
      "then": "each render received the exact value, stdout holds the text with no control character and no residue of the render's colours, and the call exits 0",
      "refs": [
        "uncleanable"
      ]
    },
    {
      "id": "ac-nothing-answered",
      "name": "A command that answers nothing keeps its colours",
      "given": "a command whose run succeeds with nothing and whose render returns `\\u001b[32mdone\\u001b[39m`",
      "when": "it is called without `--json` on a stdout that takes colours",
      "then": "stdout is exactly that text and a newline",
      "refs": [
        "uncleanable",
        "colours-kept"
      ]
    },
    {
      "id": "ac-per-stream",
      "name": "stdout and stderr are decided separately",
      "given": "a command whose render and notes each return a coloured text and record `terminal.color`",
      "when": "it is called with stdout taking colours and stderr not a terminal, then the other way round",
      "then": "each time only the stream that takes colours holds style sequences, `render` was told of stdout and `notes` of stderr",
      "refs": [
        "per-stream",
        "colour-told"
      ]
    },
    {
      "id": "ac-out-is-err",
      "name": "An Io whose out is its err",
      "given": "an `Io` whose stdout is not a terminal and whose stderr takes colours, copied with its `out` set to its `err`",
      "when": "the program's `--help`, a command with a coloured render and a command that answers a document holding U+009B are called with it",
      "then": "all of it is written on stderr, the rendered text with its colours and the document cleaned, and stdout is empty",
      "refs": [
        "per-stream"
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
      "given": "calls that write a `note` (from `progress`), a `written`, an `error`, a `refused` and a `defect` line whose texts hold U+009B, U+202E and U+007F",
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
      "given": "runners that each have one fault: control characters left in text, left raw in JSON, or replaced by a visible mark; an exact value handed to `render`, or a cleaned one to a verdict; a cursor movement let through from a render; colours decided for stderr from stdout; a document cleaned when stdout is not a terminal, or left as it is on one",
      "when": "`conformance(runner)` runs on each",
      "then": "each report holds a failed case among the new ones",
      "refs": [
        "conformance"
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
      "The shape of `Io`. What is known of a stream must travel with it, so that an `Io` whose `out` is its `err` is right with nothing more to say.",
      "The name, signature and exact text of the crash function. phax's `writeDefect` at commit 6f20509 is the model, because phax's own line must not change.",
      "What `styleText` does on Node 22.12, the lowest version the package supports. The Node 26 types say that it checks `process.stdout` by default (`validateStream: true`), so an example for `notes` names stderr, and a test without a terminal turns the check off. The plan checks this on 22.12 before the README says it."
    ],
    "constraints": [
      "The body states the maintainer's answers of 2026-12-29, to be recorded with `phax artifact decide`: `escape` for q-json, in all the JSON the runner writes, `exact` for q-document-file and `offer` for q-crash. Where a question's recommendation or rationale says otherwise, the body applies. A different decision revises the matching requirements, surface and criteria.",
      "q-colour is answered by `other`. `Terminal.color` stays, `render` and `notes` receive a cleaned answer and may return colours written with any library, and every other text is cleaned whole. It abandons colours in `progress`, `say` and error sentences, and full certainty: a render that rebuilds a sequence from a cleaned value can still style the text.",
      "q-nested-styles is moot, because the package offers no style functions. Either answer changes nothing in the body.",
      "q-document-stdout is answered by `other`. A document on stdout is cleaned when stdout is a terminal and exact otherwise, with or without `--json`. It abandons the protection when another program prints the piped document as it is, such as `tool export | cat`. The danger is on a screen, `tool export > file` must keep the document's bytes, and `ls` does the same with file names (tested on macOS on 2026-12-29).",
      "The cleaning covers every write by construction, so that a write added later cannot skip it. A rendered text is the only one that asks for its style sequences to pass.",
      "The conformance suite stays free of Node and of a test runner, so its cases write their sequences by hand, and `process` is read in `src/adapters/process-io.ts` only.",
      "No released conformance case is edited.",
      "A document given as bytes is decoded before it is written on stdout, which drops a leading byte order mark today. An exact document keeps it. Bytes that are not UTF-8 stay a defect on stdout, as today.",
      "Comments of the contract that the change makes false are rewritten, such as those on `Document` (its bytes are written as they are in both modes) and on `Terminal` (read once, handed to every renderer).",
      "The release notes of the next minor version are given what changes for a program: the new shape of `Io`, the cleaned answer that `render` and `notes` receive, `terminal.color` that speaks of stderr in `notes`, carriage returns removed from text, documents cleaned on a terminal, and the new bytes of JSON, `encodedText` and `messages` included. The version, the tag and the publication stay the maintainer's.",
      "The roadmap item `control-characters` is ticked in the same change. `docs/briefs/adopt-in-phax.md` lists the differences from phax's copy: a redirected document stays exact, all the JSON escapes these characters instead of removing them or leaving them raw, and `render` and `notes` may write colours.",
      "The README's example and `examples/greet.ts` show the call to the crash function and stay the same program.",
      "`pnpm check:full` passes with no baseline entry added."
    ]
  },
  "docsPage": {
    "kind": "page",
    "page": "README.md, a new section \"Text from elsewhere, and colours\" after \"A command's texts\", and the crash function in the example of \"A command\"",
    "reader": "A program author whose commands show text they did not write, and who wants to know what the runner does with it, how to get the exact value and how to write a colour.",
    "example": "A command often shows text that you did not write, such as a commit message or a file name. That text can hold characters that a terminal acts on, so the runner removes them from everything it writes as text. You have nothing to turn on. In JSON the characters are escaped instead, so a parser still reads the original value. A document is cleaned only when it is shown on a terminal, so `tool export > file` keeps its exact bytes.\n\nYou can write colours in `render` and `notes`, with any library or with Node's `styleText`:\n\n    render: (finding) => `${styleText(\"red\", \"blocking\")}: ${finding.message}`\n\nThe values these two receive are already cleaned, so a message cannot bring a colour of its own. The runner keeps your colours when the stream is a terminal and NO_COLOR is unset, and removes them everywhere else. In every other text, such as `progress` or the sentence of an error, colours are always removed."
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
