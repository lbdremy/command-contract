import { afterEach, describe, expect, test, vi } from "vitest";
import { defineProgram } from "../../index.ts";
import { listTodos, renameTodo } from "../testing/rename-todo.ts";
import { call } from "./testing/memory-io.ts";

const todos = defineProgram({
  name: "todos",
  version: "1.0.0",
  exits: { refused: 2, defect: 70 },
  exitLabels: { 0: "done", 3: "no such todo", 4: "the todo is archived" },
  commands: [renameTodo, listTodos],
});

const env = { TODOS_DB: "db" };

/** Each argument vector, with the call it makes as one line, for the test's title. */
const calls = (
  argvs: readonly (readonly string[])[],
): { readonly argv: readonly string[]; readonly line: string }[] =>
  argvs.map((argv) => ({ argv, line: argv.join(" ") }));

// The sample's `rename` has no implementation: a call that reaches its run dies.
const renameRun = vi.spyOn(renameTodo, "run");

afterEach(() => {
  renameRun.mockClear();
});

describe("the sample commands, run up to rename-todo's run", () => {
  const refused: readonly (readonly string[])[] = [
    ["rename-todo", "t1", "--to", "one", "--force"],
    ["rename-todo"],
    ["rename-todo", "t1", "t2", "--to", "one"],
    ["list-todos", "extra"],
    ["frobnicate"],
    [],
  ];

  test.each(calls(refused))(
    "refuses `$line` with 2 and writes nothing to out",
    async ({ argv }) => {
      const result = await call(todos, { argv, env });
      expect(result.code).toBe(2);
      expect(result.out).toStrictEqual([]);
      expect(result.err.length).toBeGreaterThan(0);
      expect(renameRun).not.toHaveBeenCalled();
    },
  );

  test("names the surplus argument", async () => {
    const result = await call(todos, {
      argv: ["rename-todo", "t1", "t2", "--to", "one"],
      env,
    });
    expect(result.err.join("")).toContain("t2");
  });

  test("runs list-todos and renders a and b on two lines", async () => {
    const result = await call(todos, { argv: ["list-todos"] });
    expect(result.code).toBe(0);
    expect(result.out.join("")).toBe("a\nb\n");
    expect(result.err).toStrictEqual([]);
  });

  test.each(calls([["--help"], ["rename-todo", "--help"], ["--version"]]))(
    "answers `$line` with 0",
    async ({ argv }) => {
      const result = await call(todos, { argv });
      expect(result.code).toBe(0);
      expect(result.out.join("")).not.toBe("");
      expect(result.err).toStrictEqual([]);
      expect(renameRun).not.toHaveBeenCalled();
    },
  );
});
