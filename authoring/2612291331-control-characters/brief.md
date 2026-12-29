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
