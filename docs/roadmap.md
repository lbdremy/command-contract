# Roadmap

The open queue only, in the order it is taken. Landed work is not recorded here: the git history is the package's
history, and retired briefs, specs and plans go to their `archive/` folders. Tick an item off when it lands, prune it
once it is in the history, and delete this file when it is empty.

Opened 2026-12-11 with the six briefs under `docs/briefs/`. Each item says whether it goes through a spec and a plan,
or is done directly in an interactive session.

The rules of the queue:

- **The package before the programs.** A change to the library lands here first; phax and holdline take it with a
  version, never in a copy of their own.
- **One program per change.** holdline and phax switch in separate changes, each in its own repository.
- **The debt is paid in the code.** No item loosens a check to pass.

## Waiting on the maintainer

- [x] **Push** the repository to GitHub and apply the ruleset of `.github/rulesets/main.json` (2026-12-14).
- [x] **phax's run records** (2026-12-14): kept in this repository, on `phax/records/v1`, without the sessions'
      transcripts and logs, which this public repository would publish.

## Now — what a program's reference says

- [x] **`manual-entry`** (2026-12-14) — `docs/briefs/manual-entry.md`, spec. A command declares its manual entry, written by
      hand, and the usage spec writes it as `help_md`.
- [x] **`exit-codes-in-the-spec`** (2026-12-22) — `docs/briefs/exit-codes-in-the-spec.md`, spec. A command's exit codes as usage
      `exit_code` nodes, rendered as the entry's Exit Status table. It may share `manual-entry`'s spec.

## Then — published

- [x] **`first-release`** (2026-12-28) — `docs/briefs/first-release.md`, direct, with the maintainer for npm's trusted
      publisher. 0.1.0 on npm, from the release workflow, with provenance.
- [x] **usage 7.6.0** (2026-12-28) — direct, from 2026-12-15, once the version has waited its seven days. Nothing in it is needed:
      a command's `env` nodes are read from 7.5.0.

## Then — before the programs take it

- [x] **`control-characters`** (2026-12-29) — `docs/briefs/control-characters.md`, spec. The runner removes from its
      text the characters that a terminal acts on, as phax's copy has done since 2026-12-24.
- [x] **0.2.0** (2026-12-29) — direct, with the maintainer for the tag. It releases `control-characters`. holdline took
      it in its 0.4.0, and reports its own crashes with `writeDefect`.
- [ ] **`next-steps`** — no brief yet, and it waits on phax. An error and an answer carry the commands to run next, as
      data. phax builds it first in its own copy (spec `next-steps-as-data`), so that its shape is tried on real
      commands before the package publishes it. The maintainer decided so on 2026-12-28.

## Then — the programs, one at a time

- [x] **`adopt-in-holdline`** (2026-12-29) — `docs/briefs/adopt-in-holdline.md`, spec in holdline. holdline
      depends on 0.1.0 and its `src/commands/` is deleted.

## Then — the debt

- [x] **`usageSpec` refuses what the runner refuses** (2026-12-30) — direct. `usageSpec(program)`, called from a
      script, throws on a misdeclared topic or an empty manual entry, with the sentence the runner stops the program
      with. Deferred from the `manual-entry` run's code review (F7).

- [ ] **`readonly-contract`** — `docs/briefs/readonly-contract.md`, spec. The contract's types deeply readonly and
      free of `any`, its classes in the contracts: the baselines' debt for them paid.

- [ ] **`split-the-large-files`** — no brief yet, spec. The files and the functions that are too long, those that take
      too many parameters, and the code used before it is defined: the rest of `oxlint-baseline.json` once
      `readonly-contract` has landed. `src/internal/runner/run.ts` is the largest.
