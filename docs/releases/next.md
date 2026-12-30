# command-contract, next version

- **`usageSpec` refuses the topics and manual entries that stop your program.** The runner already stops a program that
  declares an empty manual entry, or a topic that has no text, is not in kebab-case or is declared twice. But a script
  that called `usageSpec(program)` still got a spec, with the faulty text in it. The function now throws an `Error`
  with the message that the runner prints, such as `bare declares a manual with no text`. If your script stops on it,
  correct the text that the message names.
- **`defineProgram` always answers a new object.** It already did so for a program with a group, but it returned the
  very object it was given for a program of commands alone. The content is the same in both cases, so your program runs
  as before. Only a script that compares the two objects with `===` sees a difference.
