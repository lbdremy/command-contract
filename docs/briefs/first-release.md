`first-release`: `@lbdremy/command-contract` 0.1.0 published on npm from its release workflow, with provenance, so
that phax and holdline can depend on it.

## Why

The package exists so that one library replaces the copies programs carry. A program can only depend on it once it
is published.

## What exists (read it; do not restate it)

- **The workflow:** [`.github/workflows/release.yml`](../../.github/workflows/release.yml), run on a tag
  `v<X.Y.Z>`: the preflight, every check, the security audit, the package checked from its tarball, then
  `npm publish` with provenance and the GitHub Release.
- **The checks a release runs:** [`scripts/release/preflight.sh`](../../scripts/release/preflight.sh) (the tag names
  the manifest's version, the version's notes exist) and [`scripts/package/verify.sh`](../../scripts/package/verify.sh)
  (the tarball's files and manifest, an install into an empty project, each entry imported and typechecked).
- **holdline's release:** the same workflow, published as `@lbdremy/holdline` on 2026-12-09, and the commands it
  has since added to open and cut a version.

## Settled (do not reopen)

1. **Published from CI only,** through npm's trusted publisher, with provenance. No token.
2. **0.x.** The contract may still change between minor versions; each release's notes say what to change.

## Waiting on the maintainer

- The repository pushed to GitHub, and the ruleset of `.github/rulesets/main.json` applied.
- The package declared on npmjs.com with this repository's release workflow as its trusted publisher.

## Open questions

- **Before or after the manual:** whether 0.1.0 carries `manual-entry` and `exit-codes-in-the-spec`, so that the
  programs adopt them with the package, or ships first.
- **holdline's release commands:** whether the package takes them, or tags by hand while it has one maintainer.

## Out of scope

- Switching phax and holdline to the package (`adopt-in-holdline`, `adopt-in-phax`).
