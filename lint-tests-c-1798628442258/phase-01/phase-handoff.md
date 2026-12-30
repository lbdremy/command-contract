## What was delivered

- The listed Oxlint findings are fixed in src/internal/runner/{cli-arguments.property.test.ts, samples.test.ts, testing/todos.ts}, src/internal/testing/property/{harness.ts, argv-inputs.ts, argv-program.ts} and src/internal/refusal/adapter.test.ts; no export was added or renamed.
- src/internal/testing/rename-todo.ts defines rename as a real function returning Effect.die, in place of the former declare const.

## Key decisions and why

- The sample rename in rename-todo.ts dies with its own Error when run, and no longer throws a ReferenceError. — type-escapes/no-ambient-value asks for a real definition; the call still ends in a defect and no test expectation changed.
- argv-inputs.ts joins word lists through a local joined(head, tail) function. — A spread inside map trips oxc/no-map-spread, and concat trips unicorn/prefer-spread.

## Exact locations (file paths and exported names)

- src/internal/testing/rename-todo.ts — renameTodo, listTodos

## What a reader needs to know

- type-escapes/no-ambient-value is not yet on in .oxlintrc.json, so the gate does not check the rename-todo.ts fix.

## Deviations and their justifications

- (none)
