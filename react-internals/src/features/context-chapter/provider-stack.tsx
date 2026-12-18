import { StepCaption, StepCode, StepControls } from "~/features/step-through/step-controls";
import { useTreeWalk } from "~/features/tree-walk/use-tree-walk";
import { CodeFrame } from "~/ui/code-block";
import { cn } from "~/ui/cn";
import { HighlightedCode } from "~/ui/highlighted-code";

import {
  buildStackSteps,
  DEFAULT_VALUE,
  flattenTree,
  STACK_TREE,
  type NodeStatus,
} from "./provider-stack-steps";

const STEPS = buildStackSteps(STACK_TREE);
const ROWS = flattenTree(STACK_TREE);

/** The code of the tree being walked. Every row of the tree is one of these lines. */
const SOURCE = [
  `const ThemeContext = createContext("${DEFAULT_VALUE}"); // the default`,
  "",
  "function App() {",
  "  return (",
  "    <>",
  "      <Toolbar />",
  '      <ThemeContext value="dark">',
  "        <Page />",
  "      </ThemeContext>",
  "    </>",
  "  );",
  "}",
  "",
  "function Page() {",
  "  return (",
  "    <>",
  "      <Header />",
  '      <ThemeContext value="light">',
  "        <Card />",
  "      </ThemeContext>",
  "      <Footer />",
  "    </>",
  "  );",
  "}",
  "",
  "// Toolbar, Header, Card and Footer each read the theme:",
  "function Header() {",
  "  const theme = useContext(ThemeContext);",
  "  return <h2 className={theme}>…</h2>;",
  "}",
];

/** The source line of each fiber: where it begins, and where a provider closes. */
const LINES: Record<string, { begin: number; complete: number }> = {
  app: { begin: 2, complete: 11 },
  toolbar: { begin: 5, complete: 5 },
  dark: { begin: 6, complete: 8 },
  page: { begin: 7, complete: 7 },
  header: { begin: 16, complete: 16 },
  light: { begin: 17, complete: 19 },
  card: { begin: 18, complete: 18 },
  footer: { begin: 20, complete: 20 },
};

const INTRO = {
  title: "Press Step",
  text: `Before React walks anything, _currentValue holds the default passed to createContext: "${DEFAULT_VALUE}". It is not a provider; it is what a reader gets when no provider is above it.`,
};

/** React's walk over a tree with nested providers, showing `_currentValue` and the saved values. */
export function ProviderStack() {
  const walk = useTreeWalk({ total: STEPS.length, interval: 1000 });
  const step = STEPS[walk.cursor] ?? null;
  const currentValue = step?.currentValue ?? DEFAULT_VALUE;
  const saved = step?.saved ?? [];
  const lines = step ? (LINES[step.nodeId] ?? null) : null;
  let activeLine = 0;

  if (lines) {
    activeLine = step?.phase === "begin" ? lines.begin : lines.complete;
  }

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3">
      <StepControls
        cursor={walk.cursor}
        total={STEPS.length}
        onPrev={walk.prev}
        onNext={walk.next}
        onReset={walk.reset}
      />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <CodeFrame className="text-xs/5">
          {SOURCE.map((line, index) => (
            <span
              // Lines are fixed and some are empty or repeated, so position is the identity.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              className={cn(
                "-mx-3 block min-h-5 px-3",
                index === activeLine &&
                  "bg-pkg-reconciler/15 shadow-pkg-reconciler shadow-[inset_2px_0]",
              )}
            >
              <HighlightedCode code={line} />
            </span>
          ))}
        </CodeFrame>

        <div className="flex flex-col gap-3">
          <ol className="border-line bg-surface flex flex-col gap-1 rounded-lg border p-2">
            {ROWS.map(({ node, depth }) => {
              const status: NodeStatus = step?.status[node.id] ?? "waiting";
              const read = step?.reads[node.id] ?? null;
              const isCurrent = step?.nodeId === node.id;

              return (
                <li
                  key={node.id}
                  style={{ marginLeft: `${depth * 0.75}rem` }}
                  className={cn(
                    "flex flex-wrap items-center gap-x-2 rounded-md border px-2 py-1 font-mono text-xs transition-colors",
                    status === "waiting" && "border-line text-muted-foreground",
                    status === "begun" && "border-pkg-reconciler bg-pkg-reconciler/10 text-ink",
                    status === "completed" && "border-pkg-dom/60 bg-pkg-dom/10 text-ink",
                    node.kind === "provider" && "border-dashed",
                    isCurrent && "ring-pkg-reconciler/35 ring-2",
                    isCurrent && step?.phase === "complete" && "ring-pkg-dom/35",
                  )}
                >
                  <span>{node.kind === "provider" ? "<ThemeContext>" : `<${node.label}>`}</span>
                  <span className="text-faint shrink-0">
                    props {node.kind === "provider" ? `{ value: "${node.value ?? ""}" }` : "{}"}
                  </span>
                  {node.kind === "reader" ? (
                    <span className="text-faint ml-auto shrink-0">
                      theme ={" "}
                      <span className={cn(read !== null && "text-ink")}>
                        {read === null ? "?" : `"${read}"`}
                      </span>
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>

          <div className="border-line bg-surface grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
            <div>
              <p className="text-faint font-mono text-xs">ThemeContext._currentValue</p>
              <p className="text-ink font-mono text-xl">&quot;{currentValue}&quot;</p>
              <p className="text-faint text-xs">
                {currentValue === DEFAULT_VALUE && saved.length === 0
                  ? "the createContext default"
                  : `set by <ThemeContext value="${currentValue}">`}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-faint font-mono text-xs">stack (an array)</p>
              <p className="font-mono text-sm">
                <span className="text-faint">[</span>
                {saved.map((value, index) => (
                  <span
                    // The stack only grows and shrinks at the end; position is the identity.
                    // oxlint-disable-next-line react/no-array-index-key
                    key={index}
                    className={cn(
                      index === saved.length - 1 && step?.stackOp === "push"
                        ? "text-pkg-reconciler"
                        : "text-ink",
                    )}
                  >
                    {index > 0 ? <span className="text-faint">, </span> : " "}
                    &quot;{value}&quot;
                  </span>
                ))}
                <span className="text-faint"> ]</span>
              </p>
              <p className="text-faint font-mono text-xs">
                {step?.stackOp === "push" ? `push("${saved.at(-1) ?? ""}")` : null}
                {step?.stackOp === "pop" ? `pop() → "${currentValue}"` : null}
                {!step?.stackOp ? `length ${saved.length}` : null}
              </p>
            </div>
          </div>
        </div>
      </div>

      <StepCode code={step?.code ?? null} />
      <StepCaption title={step?.title ?? INTRO.title} text={step?.text ?? INTRO.text} />
    </figure>
  );
}
