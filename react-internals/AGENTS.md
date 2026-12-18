<!-- intent-skills:start -->

## TanStack Intent skills

The TanStack packages here (Start, Router, Markdown, Highlight, Hotkeys) ship agent skills inside
their npm packages, matched to the installed version. They are newer than most training data, so
before writing or changing code that uses one of them, find and read its skill:

```sh
pnpm exec intent list                    # every package's skills, with "use when"
pnpm exec intent load <package>#<skill>  # print one skill
```

<!-- intent-skills:end -->

# React internals, explained

An editorial site for understanding React 19 from the inside: how JSX becomes fibers, how React
walks and double-buffers the tree, where hooks live, how updates are queued and committed. Each
chapter is prose with interactive widgets placed where the text needs them. The reader is a
developer who uses React daily and wants an accurate mental model, not a tour of the API.

## What to keep in mind

- **Accuracy over plausibility.** Every claim about React's internals should match React's source.
  Check it in `node_modules/react-dom/cjs/react-dom-client.development.js` (the reconciler is
  bundled there) rather than writing from memory, and say so when something is unverified.
- **The lab runs on our own engine.** `src/engine/` is a step-by-step mini React in plain
  TypeScript that uses React's real internal names, so every step can be paused and shown. It is
  a model, not React: keep its names and order faithful, and use real React (`src/sandbox/`) when
  you need ground truth.
- **Show first, explain briefly.** A widget should make its point before any text does; captions
  are one sentence, and depth lives in the prose around it.
- **Prefer established packages.** If a well-maintained, modern package offers primitives for
  something we are about to hand-roll (a graph, a parser, keyboard handling, an animation), propose
  it to the owner with its trade-offs before building it ourselves.
- **Tests only when they pay off.** Don't add tests by default. Add one when something is complex
  enough that its behavior must be easy to reproduce, such as a tricky engine path. A module-level
  end-to-end check beats many unit tests.
- Run `pnpm check` (types, lint, format) after changes. Don't commit or push unless asked.

## Read before you work on

- **Any code:** [docs/code-style.md](docs/code-style.md).
- **A lesson, widget or anything on screen:** [docs/ui-conventions.md](docs/ui-conventions.md).
