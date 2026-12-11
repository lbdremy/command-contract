import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";

const root = new URL("..", import.meta.url).pathname;
const src = join(root, "src");

const Pkg = Schema.Struct({
  name: Schema.String,
  dependencies: Schema.optional(Schema.Record(Schema.String, Schema.String)),
  peerDependencies: Schema.optional(Schema.Record(Schema.String, Schema.String)),
});

const pkg = Schema.decodeUnknownSync(Pkg)(
  JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
);

const walk = (dir: string): readonly string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });

const of = (file: string): string => relative(src, file);

// The package's code, without its tests and their helpers.
const sources = walk(src).filter(
  (file) =>
    file.endsWith(".ts") && !file.endsWith(".test.ts") && !of(file).split("/").includes("testing"),
);

// The code with its comments and its string and template literals left out, so that a word in one
// of them is not read as code: a scan that keeps code only, one character at a time.
const code = (file: string): string => {
  const text = readFileSync(file, "utf8");
  let kept = "";
  let index = 0;
  while (index < text.length) {
    const char = text.charAt(index);
    const next = text.charAt(index + 1);
    if (char === "/" && next === "/") {
      const end = text.indexOf("\n", index);
      index = end === -1 ? text.length : end;
    } else if (char === "/" && next === "*") {
      const end = text.indexOf("*/", index + 2);
      index = end === -1 ? text.length : end + 2;
    } else if (char === '"' || char === "'" || char === "`") {
      index += 1;
      while (index < text.length && text.charAt(index) !== char) {
        index += text.charAt(index) === "\\" ? 2 : 1;
      }
      index += 1;
      kept += `${char}${char}`;
    } else {
      kept += char;
      index += 1;
    }
  }
  return kept;
};

// The runner's side of the package: what only the `/commander` entry loads.
const runnerSide = (file: string): boolean =>
  ["commander.entry.ts", "adapters/", "internal/runner/"].some((part) => of(file).startsWith(part));

describe("the package", () => {
  test("is @lbdremy/command-contract", () => {
    expect(pkg.name).toBe("@lbdremy/command-contract");
  });

  test("takes effect as a peer and depends on commander alone", () => {
    expect(pkg.peerDependencies).toHaveProperty("effect");
    expect(Object.keys(pkg.dependencies ?? {})).toStrictEqual(["commander"]);
  });

  test("imports commander from src/adapters/commander.ts only", () => {
    const importing = sources.filter((file) =>
      /from\s+["']commander["']/u.test(readFileSync(file, "utf8")),
    );
    expect(importing.map(of)).toStrictEqual(["adapters/commander.ts"]);
  });

  test("keeps the contract free of the runner: nothing outside the runner's side imports it", () => {
    const reaching = sources
      .filter((file) => !runnerSide(file))
      .filter((file) =>
        /from\s+["'][^"']*(?:commander\.entry\.ts|\/adapters\/|\/runner\/)/u.test(
          readFileSync(file, "utf8"),
        ),
      );
    expect(reaching.map(of)).toStrictEqual([]);
  });

  test("reads the process in src/adapters/process-io.ts only", () => {
    const naming = sources.filter((file) => /\bprocess\b/u.test(code(file)));
    expect(naming.map(of)).toStrictEqual(["adapters/process-io.ts"]);
  });

  test("keeps the conformance suite free of node modules, a test runner and the process", () => {
    const suite = sources.filter((file) => of(file).startsWith("internal/conformance/"));
    expect(suite.length).toBeGreaterThan(0);
    for (const file of suite) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/from\s+["']node:/u);
      expect(source, file).not.toMatch(/from\s+["']vitest["']/u);
      expect(code(file), file).not.toMatch(/\bprocess\b/u);
    }
  });
});
