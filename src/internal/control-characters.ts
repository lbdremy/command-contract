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

const ESCAPE = 0x1b;

/** What may stand between the bracket and the `m` of a style sequence. */
const PARAMETERS = "0123456789;:";

/** Where the style sequence that starts at `at` ends, or `at` when none starts there. A style
 *  sequence is U+001B, `[`, any number of digits, semicolons and colons, then `m`. */
function styleEnd(text: string, at: number): number {
  if (text.codePointAt(at) !== ESCAPE || text[at + 1] !== "[") {
    return at;
  }
  let end = at + 2;
  while (end < text.length && PARAMETERS.includes(text.charAt(end))) {
    end += 1;
  }
  return text[end] === "m" ? end + 1 : at;
}

/** The text read once, from its start: each style sequence of the text as given is kept or removed
 *  whole, and so is each other control character. What a removal brings together is not read
 *  again, so it never makes a sequence. */
function sifted(
  text: string,
  kept: { readonly styles: boolean; readonly controls: boolean },
): string {
  let out = "";
  let at = 0;
  while (at < text.length) {
    const end = styleEnd(text, at);
    if (end > at) {
      out += kept.styles ? text.slice(at, end) : "";
      at = end;
    } else {
      out += kept.controls || !isControl(text.codePointAt(at) ?? 0) ? text.charAt(at) : "";
      at += 1;
    }
  }
  return out;
}

/** The text with its style sequences, and without any other control character. */
export const withStylesAlone = (text: string): string =>
  sifted(text, { styles: true, controls: false });

/** The text without its style sequences, each removed whole, nor any other control character. */
export const withoutStylesOrControls = (text: string): string =>
  sifted(text, { styles: false, controls: false });

/** The text without its style sequences, each removed whole; any other control character stays, for
 *  JSON to escape. */
export const withoutStyles = (text: string): string =>
  sifted(text, { styles: false, controls: true });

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
