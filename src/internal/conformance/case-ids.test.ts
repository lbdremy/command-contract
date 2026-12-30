import { describe, expect, test } from "vitest";
import { cases } from "./cases.ts";

// The conformance case ids of the library's cli-json run: one case per runner behaviour, under the same id in the library's TypeScript suite and in its Rust twin's
// program tests. A runner in another language names its tests after the same ids.
const RUN_IDS: readonly string[] = [
  "output.encoded-without-render",
  "json.skips-render",
  "json.grouped",
  "json.reserved",
  "json.schema-first",
  "document.unwrapped",
  "error.line",
  "refused.line",
  "defect.line",
  "notes.lines",
  "catalogue.program",
  "catalogue.command",
  "stdin.flag-sources",
  "stdin.piped",
  "stdin.terminal-refused",
  "stdin.flag-absent-unread",
  "stdin.required-flag-absent",
  "stdin.unreadable-refused",
  "written.record",
  "out.path",
  "out.dash",
  "out.reserved",
  "error.written",
  "groups.own-contracts",
  "usage.from-definitions",
  "help.long-and-examples",
];

// One case per feature beyond the first version of the contract.
const GAIN_IDS: readonly string[] = [
  "groups.nested-alone-refused",
  "groups.nested-run",
  "usage.complete-nodes",
  "exits.verdict-code",
  "exits.verdict-collides",
  "stdin.text-document",
  "stdin.flag-value-required",
  "notes.progress-streamed",
  "error.text-form",
  "error.text-reached",
  "usage.program-flag",
  "usage.json-schema-listing",
  "usage.program-exits",
  "options.program-wide",
];

describe("the conformance case ids", () => {
  const ids = cases.map((each) => each.id);

  test("are all different", () => {
    expect(new Set(RUN_IDS).size).toBe(RUN_IDS.length);
    expect(new Set(GAIN_IDS).size).toBe(GAIN_IDS.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("are dotted lower-case words", () => {
    for (const id of ids) {
      expect(id).toMatch(/^[a-z]+(?:\.[a-z-]+)*$/u);
    }
  });

  test.each([...RUN_IDS, ...GAIN_IDS])("%s is a case", (id) => {
    expect(ids).toContain(id);
  });

  test("end with the gains' cases, in the order listed", () => {
    expect(ids.slice(-GAIN_IDS.length)).toStrictEqual(GAIN_IDS);
  });
});
