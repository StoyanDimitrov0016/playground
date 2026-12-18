# UI conventions

How lessons and widgets are put together, and the decisions behind them.

## Lessons

- A chapter is a Markdown file in `src/content/lessons/` plus a route in `src/routes/` that
  renders it with `<Lesson>` (TanStack Markdown underneath).
- Place a widget with a line of its own: `<!-- widget:name -->` for the wide column, or
  `<!-- widget:name text -->` to keep it as narrow as the text. The route passes
  `widgets={{ name: <Widget /> }}`.
- Chapters build on each other. Reuse an example the reader has already seen, and link back to
  where it was introduced, instead of inventing a new one.

## Primitives

- Buttons, tabs, toggles, popovers, the sidebar and other primitives are shadcn components in
  `src/ui/` (added with `pnpm dlx shadcn@latest add <name>`, configured in `components.json`).
  We own these files: restyle them there rather than overriding them at every call site.
- They are built on Base UI (`@base-ui/react`, style `base-nova`), not Radix. Compose with the
  `render` prop, not `asChild`. A link styled as a button is a `<Link>` with
  `className={buttonVariants()}`: `Button render={<Link />}` would give it `role="button"`.
- `cn` comes from the `cn` package; `~/ui/cn` re-exports it.
- Route states live in `src/features/shell/route-states.tsx` and are the router's defaults:
  a chapter skeleton (also the server's placeholder for `ssr: false` routes), an error screen
  with Try again, and the 404. A route with a different shape (the lab) sets its own
  `pendingComponent`. Skeletons reuse the real layout and classes, so nothing moves when the page
  arrives.
- shadcn's color variables (`--background`, `--muted-foreground`, ...) hold the app's palette, in
  `src/styles/app.css`. Muted text is `text-muted-foreground`.

## Widgets

- **Show first.** The widget makes its point before any text does. One-sentence captions; the
  explanation lives in the prose around it.
- **No layout jumps.** When a widget's content changes (a step, a caption, a button label), its
  size must not. Render every variant stacked in one grid cell and hide all but the current one
  (`col-start-1 row-start-1` plus `invisible`), so the widget fits the largest variant.
- **Size from content, not numbers.** Avoid hard-coded pixel widths and heights. Let columns fit
  their content (`max-content`, rows sharing columns through `subgrid`), cap reading width in `ch`,
  and cap heights by the screen (`h-[min(28rem,70dvh)]`) when something must scroll.
- **Check a phone.** No page may scroll sideways at 375px. Wide content (tables, code, canvases)
  scrolls inside its own box.
- **Graphs and trees** use React Flow (`@xyflow/react`) primitives, like the lab's fiber canvas
  and the Trees chapter's walk. Turn off pan and scroll-zoom inside lessons so the page scrolls.
- **Colors carry meaning.** Each React package has a color (`pkg-react`, `pkg-scheduler`,
  `pkg-reconciler`, `pkg-dom`, `pkg-browser`); use them only to mean that package.

## Code on screen

- All code is colored by TanStack Highlight through `src/ui/highlighter.ts`, rendered with
  `HighlightedCode`, `CodeBlock` or `CodeFrame`. Don't call a highlighter anywhere else.
- Token colors are the `.th-*` rules in `src/styles/app.css`.

## Keyboard

- Shortcuts go through TanStack Hotkeys (`useHotkey`, `useHotkeys`), never a raw `keydown`
  listener.
- A widget's keys are scoped to the widget with a `target` ref, so Space still scrolls the page.
  Page-wide keys belong only to full-page tools like the lab.
- Show each binding on its button (`useFormatForDisplay`, `aria-keyshortcuts`).
- Add keyboard controls only to widgets the owner has approved for them.
