import { StepCaption, StepCode, StepControls } from "~/features/step-through/step-controls";
import { useTreeWalk } from "~/features/tree-walk/use-tree-walk";
import { cn } from "~/ui/cn";

import { PATH_ROWS, PATH_STEPS } from "./event-path-steps";

const INTRO = {
  title: "Press Step",
  text: "Counter renders a <button>, inside a toolbar <div> that also listens for clicks. Follow one click.",
};

/** A click, from the browser's native event to a lane on Counter's fiber. */
export function EventPath() {
  const walk = useTreeWalk({ total: PATH_STEPS.length, interval: 1600 });
  const step = PATH_STEPS[walk.cursor] ?? null;

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3">
      <StepControls
        cursor={walk.cursor}
        total={PATH_STEPS.length}
        onPrev={walk.prev}
        onNext={walk.next}
        onReset={walk.reset}
      />

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_15rem]">
        <ol className="border-line bg-surface flex flex-col gap-1 rounded-lg border p-2">
          {PATH_ROWS.map((row) => {
            const isFocus = step?.focus.includes(row.id) ?? false;
            const hasLanes = step?.lanes.includes(row.id) ?? false;
            const hasChildLanes = step?.childLanes.includes(row.id) ?? false;

            return (
              <li
                key={row.id}
                style={{ marginLeft: `${row.depth * 0.9}rem` }}
                className={cn(
                  "flex flex-wrap items-center gap-x-2 rounded-md border px-2 py-1 font-mono text-xs transition-colors",
                  isFocus
                    ? "border-pkg-reconciler bg-pkg-reconciler/10 text-ink"
                    : "border-line text-muted-foreground",
                  row.kind === "container" && "border-dashed",
                )}
              >
                <span>{row.label}</span>
                <span className="text-faint">{row.kind}</span>
                {row.handler ? <span className="text-pkg-dom">{row.handler}</span> : null}
                <span className="ml-auto flex gap-2">
                  {hasLanes ? <span className="text-pkg-scheduler">lanes: 2</span> : null}
                  {hasChildLanes ? <span className="text-pkg-scheduler">childLanes: 2</span> : null}
                </span>
              </li>
            );
          })}
        </ol>

        <dl className="border-line bg-surface flex flex-col gap-1 rounded-lg border p-3 text-xs">
          <dt className="text-faint font-mono">update priority (ReactDOMSharedInternals.p)</dt>
          <dd className="text-ink font-mono">{step?.priority ?? "0 (none)"}</dd>
          <dt className="text-faint mt-2 font-mono">handlers to call</dt>
          <dd className="text-ink font-mono">
            {step && step.listeners.length > 0 ? (
              <ol className="flex flex-col gap-0.5">
                {step.listeners.map((listener, index) => (
                  <li key={listener}>
                    {index + 1}. {listener}
                  </li>
                ))}
              </ol>
            ) : (
              <span className="text-muted-foreground">none</span>
            )}
          </dd>
          <dt className="text-faint mt-2 font-mono">root.pendingLanes</dt>
          <dd
            className={cn(
              "font-mono",
              step && step.pendingLanes !== "0" ? "text-pkg-scheduler" : "text-muted-foreground",
            )}
          >
            {step?.pendingLanes ?? "0"}
          </dd>
        </dl>
      </div>

      <StepCode code={step?.code ?? null} />
      <StepCaption title={step?.title ?? INTRO.title} text={step?.text ?? INTRO.text} />
    </figure>
  );
}
