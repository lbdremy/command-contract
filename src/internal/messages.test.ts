import { describe, expect, test } from "vitest";
import { encodedText, messages } from "./messages.ts";

const HOSTILE = "a\u001B[2Kb\u009Bc\u202Ed\u007Fe";
const ESCAPED = String.raw`a\u001b[2Kb\u009bc\u202ed\u007fe`;
const RAW = ["\u001B", "\u009B", "\u202E", "\u007F"];

const record = { path: HOSTILE, format: HOSTILE, digest: HOSTILE };

/** What each exported function writes of the hostile text, and the value it reads back as. */
const rows = [
  { name: "encodedText", text: encodedText({ said: HOSTILE }), value: { said: HOSTILE } },
  { name: "note", text: messages.note(HOSTILE), value: { kind: "note", text: HOSTILE } },
  { name: "written", text: messages.written(record), value: { kind: "written", ...record } },
  {
    name: "error",
    text: messages.error({
      error: HOSTILE,
      exit: 3,
      fields: { [HOSTILE]: HOSTILE },
      written: [record],
    }),
    value: {
      kind: "error",
      error: HOSTILE,
      exit: 3,
      fields: { [HOSTILE]: HOSTILE },
      written: [record],
    },
  },
  {
    name: "refused",
    text: messages.refused({
      source: "args",
      path: [HOSTILE, 0],
      expected: HOSTILE,
      text: HOSTILE,
      exit: 2,
    }),
    value: {
      kind: "refused",
      source: "args",
      path: [HOSTILE, 0],
      expected: HOSTILE,
      text: HOSTILE,
      exit: 2,
    },
  },
  {
    name: "defect",
    text: messages.defect({ text: HOSTILE, exit: 70 }),
    value: { kind: "defect", text: HOSTILE, exit: 70 },
  },
];

describe("the exported JSON functions", () => {
  test.each(rows)("$name escapes the characters and keeps the strings", ({ text, value }) => {
    expect(text).toContain(ESCAPED);
    expect(RAW.filter((char) => text.includes(char))).toStrictEqual([]);
    expect(JSON.parse(text)).toStrictEqual(value);
  });
});

describe("JSON without these characters", () => {
  test("keeps its bytes, accents and emoji included", () => {
    expect(encodedText({ said: 'é 🎉\t"x"\n', n: 1 })).toBe(
      '{\n  "said": "é 🎉\\t\\"x\\"\\n",\n  "n": 1\n}\n',
    );
    expect(messages.note("é 🎉")).toBe('{"kind":"note","text":"é 🎉"}\n');
  });
});
