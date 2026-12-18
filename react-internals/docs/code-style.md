# Code style

oxfmt and oxlint enforce formatting and many of these rules (`pnpm check`). This page covers the
choices behind them and the ones no tool checks.

## Control flow

- Always use braces for `if`, `else` and loops, with the body on its own line. No one-line ifs.
- No nested ternaries. Use an early return, or a small function with `if`s.
- Inside a function, separate logical clusters (setup, parsing, loops, return) with a blank line.

## Values

- `null` means "no value"; don't use `undefined`. Check absence with `!value`.
- Optional props that may be absent default to `null` in the destructuring
  (`{ className = null }`), because the project's TypeScript settings reject passing `undefined`.

## Components and hooks

- A component is `export function Name({ a, b }: NameProps)`, with its `NameProps` interface
  directly above it.
- A hook is `useName({ a }: UseNameOptions)`, with a `UseNameOptions` interface above it, even for
  a single argument.
- At most one or two components per file. Prefer composing small components over adding props.
- Logic lives in hooks or plain TypeScript modules; components stay presentational.

## Files

- File and folder names are kebab-case: lowercase letters and digits joined by `-`
  (`fiber-tree-view.tsx`, not `FiberTreeView.tsx`).
- UI lives in `src/features/<feature>/`. Shared building blocks live in `src/ui/`.

## Formatting

- Semicolons, double quotes, lines up to 100 characters. Run `npx oxfmt` to format.
- Lesson Markdown (`src/content/lessons/`) is not formatted by oxfmt; keep code samples in it
  narrow enough that they don't scroll in the text column.
