import { Data } from "effect";
import { describe, expect, test } from "vitest";
import { writeDefect } from "./write-defect.ts";

class DatabaseLocked extends Data.TaggedError("DatabaseLocked")<{ readonly path: string }> {}

/** What `writeDefect` writes on each stream of a process that records both. */
function written(error: unknown): { readonly stdout: string[]; readonly stderr: string[] } {
  const streams: { readonly stdout: string[]; readonly stderr: string[] } = {
    stdout: [],
    stderr: [],
  };
  const host = {
    stdout: { write: (text: string): number => streams.stdout.push(text) },
    stderr: { write: (text: string): number => streams.stderr.push(text) },
  };
  writeDefect(host, error);
  return streams;
}

const withoutPrototype: unknown = Object.create(null);

describe("writeDefect", () => {
  test("writes the line of a crash on stderr, without its control characters", () => {
    expect(written(new Error("no\u001B[2K database"))).toStrictEqual({
      stdout: [],
      stderr: ["defect: no[2K database\n"],
    });
  });

  test.each([
    ["a string", "gone\u0007 wrong", "defect: gone wrong\n"],
    ["undefined", undefined, "defect: undefined\n"],
    [
      "an Error with no message",
      Object.assign(new TypeError("gone"), { message: "" }),
      "defect: TypeError\n",
    ],
    ["a tagged error", new DatabaseLocked({ path: "db" }), "defect: DatabaseLocked\n"],
    [
      "an object without a prototype",
      withoutPrototype,
      "defect: a thrown value that has no text\n",
    ],
    ["a message that ends with a newline", new Error("stopped\n"), "defect: stopped\n"],
  ])("writes %s", (_name, error, line) => {
    expect(written(error).stderr).toStrictEqual([line]);
  });
});
