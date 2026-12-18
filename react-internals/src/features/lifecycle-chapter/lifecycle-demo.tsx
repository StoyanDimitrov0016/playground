import { StrictMode, useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Button } from "~/ui/button";
import { cn } from "~/ui/cn";
import { IsolatedRoot } from "~/ui/isolated-root";
import { Switch } from "~/ui/switch";
import { useStore } from "~/lib/store";

import { LoggedClassChild } from "./logged-class-child";
import { LoggedErrorBoundary } from "./logged-error-boundary";
import { LoggedFunctionChild } from "./logged-function-child";
import { createLifecycleLog, type LifecyclePhase } from "./lifecycle-log";

const PHASE_STYLE: Record<LifecyclePhase, string> = {
  action: "text-ink",
  render: "text-pkg-reconciler",
  commit: "text-pkg-dom",
  passive: "text-pkg-scheduler",
};

const PHASE_LABEL: Record<LifecyclePhase, string> = {
  action: "",
  render: "render",
  commit: "commit",
  passive: "after paint",
};

/** Mounts real components in real React 19 and logs every lifecycle call they receive. */
export function LifecycleDemo() {
  const [lifecycle] = useState(createLifecycleLog);
  const entries = useStore({ store: lifecycle.store, select: (state) => state });
  const [mounted, setMounted] = useState(false);
  const [label, setLabel] = useState(1);
  const [broken, setBroken] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [strict, setStrict] = useState(false);
  const strictId = useId();
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;

    // Follow the newest call, so the log reads like a console.
    if (!list || entries.length === 0) {
      return;
    }

    list.scrollTop = list.scrollHeight;
  }, [entries]);

  const act = (name: string, change: () => void): void => {
    lifecycle.log("You", name, "action");
    change();
  };

  const changeStrict = (checked: boolean): void => {
    reset();
    setStrict(checked);
  };

  const reset = (): void => {
    lifecycle.clear();
    setMounted(false);
    setBroken(false);
    setLabel(1);
    setGeneration((value) => value + 1);
  };

  return (
    <figure className="border-line bg-panel flex flex-col gap-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="xs"
          variant="default"
          disabled={mounted}
          onClick={() => act("mount", () => setMounted(true))}
        >
          Mount
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!mounted || broken}
          onClick={() => act("update the label prop", () => setLabel((value) => value + 1))}
        >
          Update
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!mounted}
          onClick={() => act("unmount", () => setMounted(false))}
        >
          Unmount
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!mounted || broken}
          onClick={() => act("make ClassChild throw", () => setBroken(true))}
        >
          Throw an error
        </Button>
        <label
          htmlFor={strictId}
          className="text-muted-foreground ml-auto flex items-center gap-2 text-sm"
        >
          <Switch id={strictId} checked={strict} onCheckedChange={changeStrict} />
          StrictMode
        </label>
        <Button size="xs" variant="ghost" onClick={reset}>
          Reset
        </Button>
      </div>

      <div className="border-line bg-surface flex min-h-20 flex-col justify-center gap-1 rounded-lg border px-3 py-2">
        {mounted ? null : <p className="text-faint text-sm">Nothing mounted. Press Mount.</p>}
        <IsolatedRoot>
          {/* StrictMode only replays effects for components added inside it, so it stays put. */}
          <DemoTree strict={strict}>
            {mounted ? (
              <LoggedErrorBoundary key={generation} log={lifecycle.log}>
                <LoggedClassChild
                  label={`hello #${label}`}
                  shouldThrow={broken}
                  log={lifecycle.log}
                />
                <LoggedFunctionChild label={`hello #${label}`} log={lifecycle.log} />
              </LoggedErrorBoundary>
            ) : null}
          </DemoTree>
        </IsolatedRoot>
      </div>

      <ol
        ref={listRef}
        aria-label="Lifecycle calls"
        className="border-line bg-surface grid h-[min(18rem,50dvh)] grid-cols-[max-content_minmax(0,1fr)_max-content] content-start gap-x-2 overflow-y-auto rounded-lg border p-2 font-mono text-xs"
      >
        {entries.length === 0 ? (
          <li className="text-faint col-span-3 p-1">
            Calls appear here, in the order React makes them.
          </li>
        ) : null}
        {entries.map((entry) => (
          <li
            key={entry.id}
            className={cn(
              "col-span-3 grid grid-cols-subgrid px-1 py-0.5",
              entry.phase === "action" &&
                "border-line mt-2 border-t pt-2 first:mt-0 first:border-0",
            )}
          >
            {entry.phase === "action" ? (
              <span className="text-ink col-span-3">▸ you: {entry.what}</span>
            ) : (
              <>
                <span className="text-faint">{entry.who}</span>
                <span className={PHASE_STYLE[entry.phase]}>{entry.what}</span>
                <span className="text-faint text-right">{PHASE_LABEL[entry.phase]}</span>
              </>
            )}
          </li>
        ))}
      </ol>

      <figcaption className="text-muted-foreground text-sm">
        Real components in their own React 19 root. Turn on StrictMode to see what development
        builds add: every render-phase call twice, and every effect mounted, cleaned up and mounted
        again.
      </figcaption>
    </figure>
  );
}

interface DemoTreeProps {
  strict: boolean;
  children: ReactNode;
}

function DemoTree({ strict, children }: DemoTreeProps) {
  if (strict) {
    return <StrictMode>{children}</StrictMode>;
  }

  return children;
}
