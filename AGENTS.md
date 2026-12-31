# AGENTS.md

Guidance for an agent working in this repository.

## What this is

`@lbdremy/command-contract`: a command line declared as typed commands. A command's arguments,
flags, environment, stdin, output and errors are Effect Schema contracts; a runner decodes a call
against them, runs the command and writes its answer; the help, the usage spec and the JSON Schemas
are written from the same declaration. The package ships three entries: the contract (`.`), the
runner on commander (`./commander`) and the conformance suite (`./conformance`).

## Layout

The package follows the library standard, `@steme-dev/standard-library`, which `standard/` extends
by one import: commander, in the adapters, where the runner drives it. `steme.unit.json` binds
the standard's layers to the tree:

| Layer     | Where                                                                    | What                                                                                            |
| --------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| api       | `src/index.ts`, `src/*.entry.ts`                                         | The three entries. They re-export, and hold no code.                                            |
| contracts | `src/contracts/`                                                         | The public shapes: a command, a group, a program, the reserved options, the conformance report. |
| internal  | `src/internal/`                                                          | The implementation: defining, the usage spec, the catalogue, refusals, the suite, the runner.   |
| adapters  | `src/adapters/`                                                          | commander, and the process. `process` is read in `process-io.ts` only.                          |
| build     | `scripts/`                                                               | Packing, releasing, auditing.                                                                   |
| config    | `package.json`, `tsconfig*.json`, the tools' configuration and baselines | Read by the toolchain.                                                                          |

A test sits beside the code it tests, `<name>.test.ts`; its helpers in a `testing/` folder beside
it. Both are the tests concept of internal. `src/package.test.ts` holds what the layout depends on:
commander imported by its adapter only, the contract free of the runner, the process read in one
file, the conformance suite free of Node and of a test runner.

`steme audit` judges the code against the standard; what it accepts as debt is in
`steme.baseline.json`, each entry with why. The standard is resolved from a steme checkout beside
this one (`standard/package.json`), until it is published.

## What comes next

`docs/roadmap.md` holds the open queue, in the order it is taken; each item names its brief under `docs/briefs/`.
Read both before starting work on the package, and update the roadmap in the change that moves an item.

## The conformance suite

`src/internal/conformance/cases.ts` holds one case per behaviour of a runner, each under an id.
Once released, a case is never edited: a change of behaviour is a new case. A runner in another
language names its tests after the same ids.

## Checks

Code is done when `pnpm check:full` passes: the type check, the compiler options, the tests,
Oxlint, the formatter and Knip, and, where steme is installed, `steme audit` adds nothing past its
baseline. Oxlint, Knip and the compiler options are held by holdline against
`oxlint-baseline.json`, `knip-baseline.json` and one file per compiler configuration,
`tsconfig-baseline.json` and `tsconfig.test-baseline.json`: a finding not in a baseline fails, and
a baseline only shrinks (`pnpm lint:prune`, `pnpm knip:prune`, `pnpm tsconfig:prune`). Never add an
entry to make a check pass; never write a disable comment.

Tools are pinned by `mise.toml`; run them through `mise exec -- pnpm …`.

`pnpm build` then `bash scripts/package/verify.sh` packs the package, installs it in an empty
project and imports each entry from there.

## Documentation

Follow the `write-docs` skill (`.claude/skills/write-docs/`) when you write or change a docs page, the README, release
notes, a command's help or an error message. It has rules for every page and one file per type of page. When a change
touches a paragraph, rewrite the whole paragraph instead of inserting the new detail into a sentence.

## Releasing

A release is the maintainer's: a tag `v<X.Y.Z>` on a reviewed commit whose `package.json` has that
version, with its notes in `docs/releases/<X.Y.Z>.md`. The release workflow checks, packs, and
publishes to npm with provenance. Never push a tag, publish, or push to `main` unasked.
