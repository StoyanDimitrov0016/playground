import { ArrowDown } from "lucide-react";

import type { HookSnapshot } from "~/engine";
import { cn } from "~/ui/cn";

import { UpdateChain } from "./update-chain";

export interface HookListProps {
  hooks: HookSnapshot[];
  focusIndex: number | null;
  kindIsInferred: boolean;
}

/** `fiber.memoizedState` → hook → hook → null. Position in this chain is the hook's identity. */
export function HookList({ hooks, focusIndex, kindIsInferred }: HookListProps) {
  if (hooks.length === 0) {
    return <p className="text-faint font-mono text-[11px]">fiber.memoizedState = null</p>;
  }

  return (
    <ol className="flex flex-col items-stretch">
      {hooks.map((hook) => (
        <li key={hook.index} className="flex flex-col items-stretch">
          <div
            className={cn(
              "rounded-lg border bg-panel-2 p-2.5 transition-colors",
              hook.index === focusIndex ? "border-pkg-reconciler" : "border-line",
            )}
          >
            <div className="flex items-baseline gap-2">
              <span className="text-faint font-mono text-[11px]">#{hook.index}</span>
              <span
                className={cn("font-mono text-xs text-pkg-react", kindIsInferred && "italic")}
                title={
                  kindIsInferred
                    ? "Inferred from the shape of the hook object. React stores no hook names."
                    : "Simulation-only label. Real hook objects carry no name."
                }
              >
                {hook.kind}
              </span>
            </div>
            <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 font-mono text-[11px]">
              <dt className="text-faint">memoizedState</dt>
              <dd className="text-ink truncate">{hook.memoizedState}</dd>
              {hook.hasQueue ? (
                <>
                  <dt className="text-faint">baseState</dt>
                  <dd className="text-muted-foreground truncate">{hook.baseState}</dd>
                </>
              ) : null}
            </dl>
            {hook.hasQueue ? (
              <div className="border-line mt-2 flex flex-col gap-1.5 border-t pt-2">
                <UpdateChain label="queue.pending" updates={hook.pending} circular />
                <UpdateChain label="baseQueue" updates={hook.baseQueue} circular />
              </div>
            ) : null}
          </div>
          <div className="text-faint flex items-center gap-1 py-1 pl-3 font-mono text-[10px]">
            <ArrowDown className="size-3" />
            {hook.index === hooks.length - 1 ? "next: null" : "next"}
          </div>
        </li>
      ))}
    </ol>
  );
}
