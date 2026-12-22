/** Closes a switch over a union: a variant added later is a type error here. */
export function assertNever(value: never): never {
  throw new Error(`unreachable: ${String(value)}`);
}
