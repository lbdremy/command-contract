import { describe, expect, test } from "vitest";
import { escapedControls, withoutControls } from "./control-characters.ts";

/** The spec's definition, written out: U+0000 to U+001F except U+0009 and U+000A, U+007F to
 *  U+009F, U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069. */
const inDefinition = (code: number): boolean =>
  (code <= 0x1f && code !== 0x09 && code !== 0x0a) ||
  (code >= 0x7f && code <= 0x9f) ||
  code === 0x06_1c ||
  code === 0x20_0e ||
  code === 0x20_0f ||
  (code >= 0x20_2a && code <= 0x20_2e) ||
  (code >= 0x20_66 && code <= 0x20_69);

const CODE_UNITS = Array.from({ length: 0x1_00_00 }, (_, code) => code);

/** The escaped form: a C0 control as JSON writes it, any other as `\u` and four digits. */
const expected = (code: number): string => {
  const json = JSON.stringify(String.fromCodePoint(code));
  return inDefinition(code) && code > 0x1f
    ? String.raw`"\u${code.toString(16).padStart(4, "0")}"`
    : json;
};

/** The code unit's JSON is not written in its escaped form, or reads back as another. */
const miswritten = (code: number): boolean => {
  const char = String.fromCodePoint(code);
  const written = escapedControls(JSON.stringify(char));
  return written !== expected(code) || JSON.parse(written) !== char;
};

/** The raw character is kept though it is in the set, or changed though it is not. */
const misjudged = (code: number): boolean => {
  const char = String.fromCodePoint(code);
  return (escapedControls(char) === char) === inDefinition(code);
};

/** The character is kept though it is in the set, or not kept as it is though it is not. */
const mishandled = (code: number): boolean => {
  const char = String.fromCodePoint(code);
  return withoutControls(char) !== (inDefinition(code) ? "" : char);
};

describe("withoutControls", () => {
  test("removes exactly the set, over U+0000 to U+FFFF", () => {
    expect(CODE_UNITS.filter((code) => mishandled(code))).toStrictEqual([]);
  });

  test.each([
    { text: "a\u001B[2Kb\u009Bc\u202Ed\u007Fe", left: "a[2Kbcde" },
    { text: "one\r\n\ttwo", left: "one\n\ttwo" },
    { text: "\u001B\u001B[31m[32m", left: "[31m[32m" },
    { text: "é 🎉\u0000 e\u0301", left: "é 🎉 e\u0301" },
    { text: "\u0007", left: "" },
  ])("leaves $left, everything else in order", ({ text, left }) => {
    expect(withoutControls(text)).toBe(left);
  });
});

describe("escapedControls", () => {
  test("escapes exactly the set, each in its own form, over U+0000 to U+FFFF", () => {
    expect(CODE_UNITS.filter((code) => miswritten(code))).toStrictEqual([]);
  });

  test("leaves raw exactly the characters outside the set, tab and newline among them", () => {
    expect(CODE_UNITS.filter((code) => misjudged(code))).toStrictEqual([]);
  });

  test("keeps a character beyond U+FFFF whole", () => {
    expect(escapedControls('"é 🎉\u009B"')).toBe(String.raw`"é 🎉\u009b"`);
  });
});
