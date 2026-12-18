import { Fragment } from "react";

import { StepCaption, StepCode, StepControls } from "~/features/step-through/step-controls";
import { useTreeWalk } from "~/features/tree-walk/use-tree-walk";
import { CodeFrame } from "~/ui/code-block";
import { cn } from "~/ui/cn";
import { HighlightedCode } from "~/ui/highlighted-code";

const COMPONENT = [
  'const ThemeContext = createContext({ theme: "light" });',
  'const UserContext = createContext("guest");',
  '// App also renders <UserContext value="Ada"> above StatusBar',
  "",
  "function StatusBar() {",
  "  const user = useContext(UserContext);",
  "  const [open, setOpen] = useState(false);",
  "  const { theme } = use(ThemeContext);",
  "  return <footer className={theme}>{user}</footer>;",
  "}",
];

interface Dependency {
  context: string;
  value: string;
}

interface DependencyStep {
  /** Index into COMPONENT of the line running now; null before or after the call. */
  line: number | null;
  title: string;
  text: string;
  code: string | null;
  /** Where React's hook cursor is in the hook list; null when it is not inside it. */
  hookCursor: number | null;
  dependencies: Dependency[] | null;
}

const LAST_RENDER: Dependency[] = [
  { context: "UserContext", value: '"Ada"' },
  { context: "ThemeContext", value: '{ theme: "light" }' },
];

const STEPS: DependencyStep[] = [
  {
    line: null,
    title: "prepareToReadContext(fiber)",
    text: "Before calling StatusBar, React empties the context list. It is rebuilt on every render, so it always lists what the latest render read.",
    code: "// prepareToReadContext(fiber)\ncurrentlyRenderingFiber = fiber;\nlastContextDependency = null;\nfiber.dependencies.firstContext = null; // start a fresh list",
    hookCursor: null,
    dependencies: [],
  },
  {
    line: 5,
    title: "useContext(UserContext)",
    text: 'readContext takes UserContext._currentValue, "Ada", and appends an item to the fiber\'s context list. The hook list is not touched: no hook object, no cursor move.',
    code: '// readContextForConsumer(fiber, UserContext)\nconst value = UserContext._currentValue; // "Ada"\nconst item = { context: UserContext, memoizedValue: value, next: null };\nif (lastContextDependency === null) {\n  fiber.dependencies = { lanes: 0, firstContext: item }; // first read\n} else {\n  lastContextDependency.next = item;\n}\nlastContextDependency = item;\nreturn value;',
    hookCursor: null,
    dependencies: [{ context: "UserContext", value: '"Ada"' }],
  },
  {
    line: 6,
    title: "useState(false)",
    text: "A real hook: the cursor takes hook object #0 from the list, as in the Hooks chapter. The context list does not change.",
    code: "// updateState\nconst hook = updateWorkInProgressHook(); // #0, the next one in fiber.memoizedState\nreturn [hook.memoizedState, hook.queue.dispatch];",
    hookCursor: 0,
    dependencies: [{ context: "UserContext", value: '"Ada"' }],
  },
  {
    line: 7,
    title: "use(ThemeContext)",
    text: 'use sees a context object and calls the same readContext. This is the second read, so the item is appended after UserContext. Last render the value was { theme: "light" }; now it is { theme: "dark" }.',
    code: '// use(usable)\nif (usable.$$typeof === REACT_CONTEXT_TYPE) {\n  return readContext(usable); // appends { context: ThemeContext, memoizedValue: { theme: "dark" } }\n}',
    hookCursor: 0,
    dependencies: [
      { context: "UserContext", value: '"Ada"' },
      { context: "ThemeContext", value: '{ theme: "dark" }' },
    ],
  },
  {
    line: null,
    title: "StatusBar returned",
    text: "The fiber now holds two separate lists: memoizedState for hooks, dependencies for contexts. A later render compares each memoizedValue with the context's _currentValue to see if StatusBar must render again.",
    code: "// checkIfContextChanged(fiber.dependencies)\nfor (let item = deps.firstContext; item !== null; item = item.next) {\n  if (!Object.is(item.context._currentValue, item.memoizedValue)) {\n    return true;\n  }\n}\nreturn false;",
    hookCursor: null,
    dependencies: [
      { context: "UserContext", value: '"Ada"' },
      { context: "ThemeContext", value: '{ theme: "dark" }' },
    ],
  },
];

const INTRO = {
  title: "Press Step",
  text: 'StatusBar from the first app, now also reading who is signed in. It rendered once with the theme "light"; now the theme is "dark" and React renders it again.',
};

/** One render of StatusBar, line by line, with the fiber's hook list and context list side by side. */
export function DependencyList() {
  const walk = useTreeWalk({ total: STEPS.length, interval: 1400 });
  const step = STEPS[walk.cursor] ?? null;
  const dependencies = step?.dependencies ?? LAST_RENDER;

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3">
      <StepControls
        cursor={walk.cursor}
        total={STEPS.length}
        onPrev={walk.prev}
        onNext={walk.next}
        onReset={walk.reset}
      />

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <CodeFrame>
          {COMPONENT.map((line, index) => (
            <span
              // Lines are fixed and some are empty, so position is the identity.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              className={cn(
                "-mx-3 block px-3",
                step?.line === index &&
                  "bg-pkg-reconciler/15 shadow-[inset_2px_0] shadow-pkg-reconciler",
              )}
            >
              <HighlightedCode code={line} />
            </span>
          ))}
        </CodeFrame>

        <dl className="border-line bg-surface flex flex-col gap-1 rounded-lg border p-3 text-xs">
          <dt className="text-faint font-mono">fiber.memoizedState (hooks)</dt>
          <dd className="flex flex-wrap items-center gap-1 font-mono">
            <span
              className={cn(
                "border-line rounded-md border px-2 py-0.5",
                step?.hookCursor === 0 ? "border-pkg-reconciler text-ink" : "text-muted-foreground",
              )}
            >
              #0 useState → false
            </span>
            <span className="text-faint">→ null</span>
          </dd>

          <dt className="text-faint mt-3 font-mono">fiber.dependencies.firstContext (contexts)</dt>
          <dd className="flex flex-wrap items-center gap-1 font-mono">
            {dependencies.map((item, index) => (
              <Fragment key={item.context}>
                {index > 0 ? <span className="text-faint">→</span> : null}
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5",
                    step === null
                      ? "border-line text-muted-foreground border-dashed"
                      : "border-pkg-reconciler/60 text-ink",
                  )}
                >
                  {item.context}
                  <span className="text-faint"> · {item.value}</span>
                </span>
              </Fragment>
            ))}
            <span className="text-faint">{dependencies.length === 0 ? "null" : "→ null"}</span>
          </dd>
          {step === null ? (
            <dd className="text-faint mt-1">dashed: left over from the last render</dd>
          ) : null}
        </dl>
      </div>

      <StepCode code={step?.code ?? null} />
      <StepCaption title={step?.title ?? INTRO.title} text={step?.text ?? INTRO.text} />
    </figure>
  );
}
