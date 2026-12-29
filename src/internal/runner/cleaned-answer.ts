// The answer as `render` and `notes` receive it: without control characters, at any depth and in
// keys, so that no value brings a style sequence into the text they return. The cleaning is done
// on the encoded form, which holds few kinds of values; `run.ts` decodes the result.
import { withoutControls } from "../control-characters.ts";

/** An encoded form without control characters, or the fact that it cannot be cleaned. `form` is
 *  the very form given when `changed` is false. */
type CleanedForm =
  | { readonly tag: "Cleaned"; readonly form: unknown; readonly changed: boolean }
  | { readonly tag: "Uncleanable" };

/** A cleaned value, in a box: no box says that the value cannot be cleaned. */
interface Clean {
  readonly value: unknown;
}

type Property = readonly [key: string, value: unknown];

/** The object's own properties, an array's length aside, or `undefined` when one is not plain
 *  data: a symbol key, an accessor, or a property that is not enumerable. */
function propertiesOf(value: object): readonly Property[] | undefined {
  const properties: Property[] = [];
  for (const key of Reflect.ownKeys(value)) {
    const property = Reflect.getOwnPropertyDescriptor(value, key);
    const isLength = key === "length" && Array.isArray(value);
    if (!isLength) {
      if (typeof key === "symbol" || property?.enumerable !== true || !("value" in property)) {
        return undefined;
      }
      properties.push([key, property.value]);
    }
  }
  return properties;
}

/** An array with a value at each index and nothing beside, or an object that is no instance of a
 *  class. */
function isPlain(value: object, properties: readonly Property[]): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  if (Array.isArray(value)) {
    return (
      prototype === Array.prototype &&
      properties.length === value.length &&
      properties.every(([key], index) => key === String(index))
    );
  }
  return prototype === Object.prototype || prototype === null;
}

/** A date, with nothing written on it: it holds a time and no text. */
const isPlainDate = (value: object): boolean =>
  Object.getPrototypeOf(value) === Date.prototype && Reflect.ownKeys(value).length === 0;

const isSame = (before: readonly Property[], after: readonly Property[]): boolean =>
  before.every(([key, value], index) => {
    const [cleanKey, cleanValue] = after[index] ?? [];
    return key === cleanKey && Object.is(value, cleanValue);
  });

/** The value cleaned. `within` are the objects that hold it: one of them met again is a cycle. */
function clean(value: unknown, within: readonly object[]): Clean | undefined {
  if (typeof value === "string") {
    return { value: withoutControls(value) };
  }
  if (typeof value === "number" || typeof value === "bigint" || typeof value === "boolean") {
    return { value };
  }
  if (value === undefined || value === null) {
    return { value };
  }
  if (typeof value !== "object" || within.includes(value)) {
    return undefined;
  }
  if (isPlainDate(value)) {
    return { value };
  }
  const properties = propertiesOf(value);
  if (properties === undefined || !isPlain(value, properties)) {
    return undefined;
  }
  const cleaned = new Map<string, unknown>();
  for (const [key, item] of properties) {
    const cleanItem = clean(item, [...within, value]);
    if (cleanItem === undefined) {
      return undefined;
    }
    cleaned.set(withoutControls(key), cleanItem.value);
  }
  // Two keys equal once cleaned: one of them would be lost.
  if (cleaned.size < properties.length) {
    return undefined;
  }
  if (isSame(properties, [...cleaned])) {
    return { value };
  }
  // `Object.fromEntries` defines each key, so that one named `__proto__` stays a key.
  return { value: Array.isArray(value) ? [...cleaned.values()] : Object.fromEntries(cleaned) };
}

/** The encoded form without control characters in its strings and its keys, at any depth. It
 *  cannot be cleaned when it holds anything but strings, numbers, bigints, booleans, dates, null,
 *  undefined, arrays and plain objects, when it holds a cycle, or when two keys of an object are
 *  equal once cleaned. */
export function cleanedForm(encoded: unknown): CleanedForm {
  const cleaned = clean(encoded, []);
  return cleaned === undefined
    ? { tag: "Uncleanable" }
    : { tag: "Cleaned", form: cleaned.value, changed: !Object.is(cleaned.value, encoded) };
}
