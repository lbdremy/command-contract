import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import * as entry from "./commander.entry.ts";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

const INDEX = "./commander.entry.ts";

const pinnedValues = ["processIo", "runner", "writeDefect"];
const pinnedTypes = ["HostProcess"];

const withoutComments = (source: string): string =>
  source.replaceAll(/\/\*[\s\S]*?\*\//gu, "").replaceAll(/^\s*\/\/.*$/gmu, "");

/** The names an entry re-exports; throws on a statement that is not a re-export. */
function reExported(source: string): string[] {
  const statements = withoutComments(source)
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s !== "");
  const names: string[] = [];
  for (const statement of statements) {
    const match = /^export (?:type )?\{(?<list>[^}]*)\} from "[^"]+"$/u.exec(statement);
    if (match === null) {
      throw new Error(`not a re-export: ${statement}`);
    }
    for (const name of (match.groups?.["list"] ?? "").split(",")) {
      if (name.trim() !== "") {
        names.push(name.trim());
      }
    }
  }
  return names;
}

describe("the root entry", () => {
  test("exposes exactly the pinned values at run time", () => {
    expect(Object.keys(entry).toSorted()).toStrictEqual(pinnedValues);
  });

  test("only re-exports, and the names it re-exports are the pinned ones", () => {
    expect(reExported(read(INDEX)).toSorted()).toStrictEqual(
      [...pinnedValues, ...pinnedTypes].toSorted(),
    );
  });
});
