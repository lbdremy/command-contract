#!/usr/bin/env bash
# What a release checks before it builds or publishes anything, run from the repository's root on the tagged commit:
# the tag names the manifest's version, and the version's notes exist (docs/releases/<version>.md), which the GitHub
# Release carries.
#   bash scripts/release/preflight.sh v0.1.0
set -euo pipefail

tag="${1:-}"
fail() { echo "✗ $*" >&2; exit 1; }

[[ "$tag" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || fail "the tag '$tag' is not v<X.Y.Z>: nothing published"
version="${tag#v}"
manifest="$(node -p 'JSON.parse(require("node:fs").readFileSync("package.json", "utf8")).version')"
[ "$version" = "$manifest" ] || fail "tag $tag does not match package.json $manifest: nothing published"
echo "✓ tag $tag matches package.json $manifest"

notes="docs/releases/$version.md"
[ -s "$notes" ] || fail "$notes is missing or empty: the release commit carries the version's notes"
echo "✓ notes: $notes"
