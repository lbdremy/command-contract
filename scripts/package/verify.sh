#!/usr/bin/env bash
# The package as a dependent gets it: packs it, checks what the tarball holds and what its manifest declares,
# installs it into an empty project with nothing but npm, imports each of its three entries from there and
# typechecks a strict project against the shipped declarations, on the node found on the PATH (CI runs it on the
# floor engines.node declares). Run `pnpm build` first.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
fail() { echo "✗ $*" >&2; exit 1; }
step() { echo "· $*"; }

# One node for the whole run: version managers resolve `node` per folder, and the run moves into temporary folders.
node_dir="$(dirname "$(node -p process.execPath)")"
export PATH="$node_dir:$PATH"
step "node $(node --version), npm $(npm --version), from $node_dir"
if [ -n "${EXPECT_NODE:-}" ] && [ "$(node --version)" != "v$EXPECT_NODE" ]; then
  fail "node is $(node --version), the floor is v$EXPECT_NODE"
fi
[ -f "$root/dist/index.js" ] || fail "no dist/: run pnpm build first"

# --- The tarball --------------------------------------------------------------------------------------------------
cd "$root"
# PACK_DIR keeps the tarball for the release to publish, the very file checked here.
pack_dir="${PACK_DIR:-$work}"
mkdir -p "$pack_dir"
npm pack --json --pack-destination "$pack_dir" > "$work/pack.json"
node - "$work/pack.json" <<'NODE'
const [{ filename, files }] = JSON.parse(require("node:fs").readFileSync(process.argv[2], "utf8"));
const allowed = (p) =>
  ["package.json", "README.md", "LICENSE", "NOTICE"].includes(p) ||
  (p.startsWith("dist/") && /\.(js|d\.ts)$/u.test(p) && !/\.test\./u.test(p) && !/\/testing\//u.test(p));
const stray = files.map((f) => f.path).filter((p) => !allowed(p));
if (stray.length > 0) {
  console.error(`✗ the tarball holds files that do not ship:\n  ${stray.join("\n  ")}`);
  process.exit(1);
}
for (const needed of ["package.json", "README.md", "LICENSE", "NOTICE", "dist/index.js", "dist/conformance.entry.js", "dist/commander.entry.js"]) {
  if (!files.some((f) => f.path === needed)) {
    console.error(`✗ the tarball lacks ${needed}`);
    process.exit(1);
  }
}
console.log(`· ${filename}: ${files.length} files, all of them shipped code, manifest, README, licence or notice`);
NODE
tarball="$pack_dir/$(node -e 'console.log(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"))[0].filename)' "$work/pack.json")"

# --- An empty project installs it, with its peer --------------------------------------------------------------------
app="$work/app"
mkdir -p "$app"
cd "$app"
printf '{ "name": "dependent", "private": true, "type": "module" }\n' > package.json
effect_range="$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).peerDependencies.effect' "$root/package.json")"
npm install --no-audit --no-fund --loglevel=error "$tarball" "effect@$effect_range" > /dev/null
pkg="$app/node_modules/@lbdremy/command-contract"
[ -d "$pkg" ] || fail "the tarball did not install as @lbdremy/command-contract"

# --- The manifest ------------------------------------------------------------------------------------------------
node - "$pkg/package.json" <<'NODE'
const m = JSON.parse(require("node:fs").readFileSync(process.argv[2], "utf8"));
const problems = [];
const deps = Object.keys(m.dependencies ?? {}).sort().join(",");
if (deps !== "commander") problems.push(`dependencies are ${deps}`);
const peers = Object.keys(m.peerDependencies ?? {}).sort().join(",");
if (peers !== "effect") problems.push(`peer dependencies are ${peers}`);
for (const script of ["preinstall", "install", "postinstall"]) {
  if (m.scripts?.[script] !== undefined) problems.push(`it runs a ${script} script`);
}
if (m.private !== undefined) problems.push("it is private");
if (m.publishConfig?.access !== "public") problems.push("publishConfig.access is not public");
if (m.engines?.node !== ">=22.12.0") problems.push(`engines.node is ${m.engines?.node}`);
if (!String(m.repository?.url).includes("github.com/lbdremy/command-contract")) problems.push("repository is not lbdremy/command-contract");
const doors = Object.keys(m.exports ?? {}).sort().join(",");
if (doors !== ".,./commander,./conformance") problems.push(`exports are ${doors}`);
for (const [door, target] of Object.entries(m.exports ?? {})) {
  if (typeof target !== "object" || !String(target.default).startsWith("./dist/")) problems.push(`${door} does not point into dist/`);
}
if (problems.length > 0) {
  console.error(`✗ the manifest: ${problems.join("; ")}`);
  process.exit(1);
}
console.log(`· the manifest: ${m.name} ${m.version}, commander as its dependency, effect as its peer, node ${m.engines.node}, three exports`);
NODE

# --- The entries -------------------------------------------------------------------------------------------------
node --input-type=module -e '
const contract = await import("@lbdremy/command-contract");
if (typeof contract.defineCommand !== "function") throw new Error("the root entry has no defineCommand");
const { conformance } = await import("@lbdremy/command-contract/conformance");
if (typeof conformance !== "function") throw new Error("./conformance has no conformance");
const { runner } = await import("@lbdremy/command-contract/commander");
if (typeof runner?.run !== "function") throw new Error("./commander has no runner.run");
console.log("· imports: the root entry, ./conformance and ./commander");
'

# The declarations: a strict project imports from each entry and typechecks against what shipped.
cat > tsconfig.json <<'JSON'
{ "compilerOptions": { "strict": true, "noEmit": true, "module": "NodeNext", "moduleResolution": "NodeNext",
  "target": "ES2022", "skipLibCheck": false, "types": [] }, "files": ["uses.ts"] }
JSON
cat > uses.ts <<'TS'
import { defineCommand } from "@lbdremy/command-contract";
import { conformance } from "@lbdremy/command-contract/conformance";
import { runner } from "@lbdremy/command-contract/commander";

export const used = [defineCommand, conformance, runner] as const;
TS
"$root/node_modules/.bin/tsc" -p tsconfig.json || fail "a strict project does not typecheck against the shipped declarations"
step "types: the three entries typecheck from the shipped declarations"

echo "✓ the package installs, imports and typechecks on node $(node --version)"
