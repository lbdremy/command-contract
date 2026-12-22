/** What labelling reads of an entry: a command's `exits` and `verdicts`, a group's `commands`. */
interface Entry {
  readonly exits?: Readonly<Record<string, number>>;
  readonly verdicts?: object;
  readonly commands?: readonly Entry[];
}

/** A label for 0 and for every code the entries declare (their `exits` and `verdicts`, a group's
 *  through its commands): every program labels its codes, so a test's program built from any
 *  commands labels each with its number. */
export function labelsOf(entries: readonly Entry[]): Readonly<Record<number, string>> {
  const labels: Record<number, string> = { 0: "code 0" };
  for (const entry of entries) {
    const codes = [
      ...Object.values(entry.exits ?? {}),
      ...Object.keys(entry.verdicts ?? {}).map(Number),
    ];
    for (const code of codes) {
      labels[code] = `code ${code}`;
    }
    Object.assign(labels, labelsOf(entry.commands ?? []));
  }
  return labels;
}
