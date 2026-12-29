import { describe, expect, test } from "vitest";
import { cleanedForm } from "./cleaned-answer.ts";

const UNCLEANABLE = { tag: "Uncleanable" };

class Point {
  public readonly x = 1;
}

/** A date that is an instance of another class. */
const otherDate: unknown = Reflect.construct(Date, [0], Point);

const cycle = (): unknown => {
  const loop: { inside: { self?: unknown } } = { inside: {} };
  loop.inside.self = loop;
  return loop;
};

const withoutPrototype = (key: string, value: unknown): unknown => {
  const made: unknown = Object.create(null, {
    [key]: { value, enumerable: true, configurable: true, writable: true },
  });
  return made;
};

describe("the cleaned form", () => {
  test.each([
    { what: "a string", given: "a\u009Bb", form: "ab" },
    { what: "a colour of a value", given: "\u001B[31mred", form: "[31mred" },
    {
      what: "strings at depth",
      given: { rows: [{ text: "a\u001Bb" }, 1, null], kept: { on: true } },
      form: { rows: [{ text: "ab" }, 1, null], kept: { on: true } },
    },
    { what: "a key", given: { "k\u202Ey": [1] }, form: { ky: [1] } },
    {
      what: "an undefined beside",
      given: { a: undefined, b: "\u007F" },
      form: { a: undefined, b: "" },
    },
  ])("$what is cleaned, and said to be changed", ({ given, form }) => {
    expect(cleanedForm(given)).toStrictEqual({ tag: "Cleaned", form, changed: true });
  });

  test.each([
    { what: "a string", given: "a\n\tb" },
    { what: "a number that is not one", given: Number.NaN },
    { what: "a date", given: new Date(0) },
    { what: "a date that is not one", given: new Date(Number.NaN) },
    { what: "a bigint", given: 1n },
    { what: "nothing", given: undefined },
    { what: "null", given: null },
    { what: "an object", given: { rows: [{ text: "a" }, [], {}], on: false } },
    { what: "an object without a prototype", given: withoutPrototype("a", "b") },
    { what: "an object met twice, which is no cycle", given: [UNCLEANABLE, UNCLEANABLE] },
  ])("$what without the characters is the very value", ({ given }) => {
    const cleaned = cleanedForm(given);
    expect(cleaned).toStrictEqual({ tag: "Cleaned", form: given, changed: false });
    expect(Object.is(Reflect.get(cleaned, "form"), given)).toBe(true);
  });

  test("a key named __proto__ stays a key", () => {
    const given: unknown = JSON.parse(String.raw`{"__proto__": {"a": "b\u009b"}}`);
    const cleaned = cleanedForm(given);
    expect(JSON.stringify(cleaned)).toBe(
      '{"tag":"Cleaned","form":{"__proto__":{"a":"b"}},"changed":true}',
    );
  });

  test("an object without a prototype is cleaned", () => {
    expect(JSON.stringify(cleanedForm(withoutPrototype("a\u009B", "b\u009B")))).toBe(
      '{"tag":"Cleaned","form":{"a":"b"},"changed":true}',
    );
  });
});

describe("a value that holds no text", () => {
  test("a date and a bigint stay beside a string that is cleaned", () => {
    const at = new Date(0);
    expect(cleanedForm({ at, size: 2n, said: "a\u009Bb" })).toStrictEqual({
      tag: "Cleaned",
      form: { at, size: 2n, said: "ab" },
      changed: true,
    });
  });
});

describe("a form that cannot be cleaned", () => {
  test.each([
    { what: "bytes", held: new Uint8Array([0x9b]) },
    { what: "a date with a text on it", held: Object.assign(new Date(0), { said: "\u009B" }) },
    { what: "an instance of a class of dates", held: otherDate },
    { what: "a function", held: (): string => "\u009B" },
    { what: "a symbol", held: Symbol("a") },
    { what: "a symbol key", held: { [Symbol("a")]: 1 } },
    { what: "an instance of a class", held: new Point() },
    { what: "a map", held: new Map([["a", "b"]]) },
    { what: "a cycle", held: cycle() },
    { what: "two keys equal once cleaned", held: { "k\u009B": 1, k: 2 } },
    {
      what: "an accessor",
      held: Object.defineProperty({}, "a", { enumerable: true, get: (): number => 1 }),
    },
    { what: "a hidden property", held: Object.defineProperty({}, "a", { value: "\u009B" }) },
    { what: "an array with a key", held: Object.assign(["a"], { b: "\u009B" }) },
    { what: "an array with a hole", held: Object.assign(["a"], { length: 2 }) },
  ])("$what, alone or at depth", ({ held }) => {
    expect(cleanedForm(held)).toStrictEqual(UNCLEANABLE);
    expect(cleanedForm({ rows: ["a\u009B", { held }] })).toStrictEqual(UNCLEANABLE);
  });
});
