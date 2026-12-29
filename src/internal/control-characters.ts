// The one definition of the control characters, the characters that drive a terminal. They are
// recognised by code point, so that no source holds one in a regular expression.

/** The set, as ranges of code points, both ends included: the C0 controls but tab and newline, DEL
 *  and the C1 controls, then the bidirectional controls. */
const RANGES: readonly (readonly [number, number])[] = [
  [0x00, 0x08],
  [0x0b, 0x1f],
  [0x7f, 0x9f],
  [0x06_1c, 0x06_1c],
  [0x20_0e, 0x20_0f],
  [0x20_2a, 0x20_2e],
  [0x20_66, 0x20_69],
];

const isControl = (code: number): boolean =>
  RANGES.some(([first, last]) => code >= first && code <= last);

/** The text without its control characters, nothing in their place: of a sequence that starts with
 *  one, the rest stays. */
export function withoutControls(text: string): string {
  let out = "";
  for (const char of text) {
    out += isControl(char.codePointAt(0) ?? 0) ? "" : char;
  }
  return out;
}

/** `\u` and four lower-case hexadecimal digits. */
const escaped = (code: number): string => `\\u${code.toString(16).padStart(4, "0")}`;

/** What `JSON.stringify` wrote, with every control character it left raw in its escaped form. A
 *  raw one can only stand inside a string there, the layout being spaces and newlines alone, so
 *  the text parses to the same value. */
export function escapedControls(json: string): string {
  let out = "";
  for (const char of json) {
    const code = char.codePointAt(0) ?? 0;
    out += isControl(code) ? escaped(code) : char;
  }
  return out;
}
