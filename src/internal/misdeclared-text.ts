/** What the check reads of a group. */
interface TextedGroup {
  readonly name: string;
  readonly manual?: string | undefined;
  readonly parent?: TextedGroup | undefined;
}

/** What the check reads of a command. */
interface TextedCommand {
  readonly name: string;
  readonly manual?: string | undefined;
  readonly topics?: readonly { readonly name: string; readonly text: string }[] | undefined;
  readonly group?: TextedGroup | undefined;
}

/** A topic's name, kebab-case. */
const TOPIC_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** A command or a group after the groups that hold it, outermost first. */
function pathOf(entry: TextedCommand): readonly TextedGroup[] {
  const path: TextedGroup[] = [entry];
  for (let group = entry.group; group !== undefined; group = group.parent) {
    path.unshift(group);
  }
  return path;
}

const nameOf = (path: readonly TextedGroup[]): string => path.map((each) => each.name).join(" ");

/** The command's first topic whose name is not kebab-case or is declared twice, or whose text is
 *  empty. */
function misdeclaredTopic(command: TextedCommand): string | undefined {
  const name = nameOf(pathOf(command));
  const seen = new Set<string>();
  for (const topic of command.topics ?? []) {
    if (!TOPIC_NAME.test(topic.name)) {
      return `${name} declares the topic '${topic.name}', which is not kebab-case`;
    }
    if (seen.has(topic.name)) {
      return `${name} declares the topic '${topic.name}' twice`;
    }
    if (topic.text.trim() === "") {
      return `${name} declares the topic '${topic.name}' with no text`;
    }
    seen.add(topic.name);
  }
  return undefined;
}

/** The first empty or whitespace-only manual entry on the command's path, a group before what it
 *  holds. */
function emptyManual(command: TextedCommand): string | undefined {
  const path = pathOf(command);
  const index = path.findIndex((each) => each.manual?.trim() === "");
  return index === -1
    ? undefined
    : `${nameOf(path.slice(0, index + 1))} declares a manual with no text`;
}

/** The first misdeclared topic of a program's commands, in program order, then the first empty
 *  manual entry. The runner stops the program on it, and `usageSpec` throws it. */
export function misdeclaredText(program: {
  readonly commands: readonly TextedCommand[];
}): string | undefined {
  for (const check of [misdeclaredTopic, emptyManual]) {
    for (const command of program.commands) {
      const found = check(command);
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
}
