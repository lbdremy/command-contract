import { describe, expect, test } from "vitest";
import {
  escapedControls,
  withoutControls,
  withoutStyles,
  withoutStylesOrControls,
  withStylesAlone,
} from "./control-characters.ts";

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

/** A character alone is no style sequence: the same characters go as from any text. */
const missifted = (code: number): boolean => {
  const char = String.fromCodePoint(code);
  const left = inDefinition(code) ? "" : char;
  return (
    withStylesAlone(char) !== left ||
    withoutStylesOrControls(char) !== left ||
    withoutStyles(char) !== char
  );
};

/** A text, and what each of the three passes leaves of it. */
const SIFTED = [
  {
    what: "a colour, then its end",
    text: "\u001B[31mred\u001B[39m",
    styled: "\u001B[31mred\u001B[39m",
    plain: "red",
    forJson: "red",
  },
  {
    what: "semicolons, colons and no parameter",
    text: "\u001B[1;38:5:9mx\u001B[m",
    styled: "\u001B[1;38:5:9mx\u001B[m",
    plain: "x",
    forJson: "x",
  },
  {
    what: "a sequence that a removal would complete",
    text: "\u001B\u001B[31m[32m",
    styled: "\u001B[31m[32m",
    plain: "[32m",
    forJson: "\u001B[32m",
  },
  {
    what: "a sequence cut by another control character",
    text: "\u001B\u009B[31mf\u001B[3\u00071mg",
    styled: "[31mf[31mg",
    plain: "[31mf[31mg",
    forJson: "\u001B\u009B[31mf\u001B[3\u00071mg",
  },
  {
    what: "sequences that are no style",
    text: "\u001B[2Ka\u001B[?25mb\u001B[ mc\u001B[>4;1md",
    styled: "[2Ka[?25mb[ mc[>4;1md",
    plain: "[2Ka[?25mb[ mc[>4;1md",
    forJson: "\u001B[2Ka\u001B[?25mb\u001B[ mc\u001B[>4;1md",
  },
  {
    what: "a style in its one-character form",
    text: "\u009B31md",
    styled: "31md",
    plain: "31md",
    forJson: "\u009B31md",
  },
  {
    what: "a sequence the text ends before",
    text: "a\u001B[31",
    styled: "a[31",
    plain: "a[31",
    forJson: "a\u001B[31",
  },
  {
    what: "characters beyond U+FFFF, lines and tabs",
    text: "é 🎉\u001B[1m\r\n\t🎉",
    styled: "é 🎉\u001B[1m\n\t🎉",
    plain: "é 🎉\n\t🎉",
    forJson: "é 🎉\r\n\t🎉",
  },
];

describe("a text that may hold style sequences", () => {
  test.each(SIFTED)("$what", ({ text, styled, plain, forJson }) => {
    expect(withStylesAlone(text)).toBe(styled);
    expect(withoutStylesOrControls(text)).toBe(plain);
    expect(withoutStyles(text)).toBe(forJson);
  });

  test("a character alone is judged by the set, over U+0000 to U+FFFF", () => {
    expect(CODE_UNITS.filter((code) => missifted(code))).toStrictEqual([]);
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
