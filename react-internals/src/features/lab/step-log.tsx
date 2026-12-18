import { useEffect, useRef } from "react";

import { PACKAGES } from "~/content/packages";
import type { Step } from "~/engine";
import { cn } from "~/ui/cn";

const WINDOW = 120;

export interface StepLogProps {
  steps: readonly Step[];
  cursor: number;
  onSeek: (index: number) => void;
}

export function StepLog({ steps, cursor, onSeek }: StepLogProps) {
  const activeRef = useRef<HTMLLIElement | null>(null);
  const start = Math.max(0, cursor - WINDOW);
  const end = Math.min(steps.length, cursor + WINDOW);
  const visible = steps.slice(start, end);

  useEffect(() => {
    const active = activeRef.current;

    const scroller = active?.closest("[data-scroll-container]") ?? null;

    if (!active || !scroller || Number(active.dataset.index) !== cursor) {
      return;
    }

    const activeBox = active.getBoundingClientRect();
    const scrollerBox = scroller.getBoundingClientRect();
    const offset = activeBox.top - scrollerBox.top - scrollerBox.height / 2;

    scroller.scrollTop += offset;
  }, [cursor]);

  return (
    // Columns: number, package dot, function, title. Rows share them through subgrid, so the
    // function column is as wide as the longest name shown.
    <ol className="grid grid-cols-[max-content_max-content_max-content_minmax(0,1fr)] font-mono text-[11.5px]">
      {visible.map((step) => {
        const isActive = step.index === cursor;
        const meta = PACKAGES[step.pkg];
        const startsTask = step.fn === "event loop" || step.fn === "microtask checkpoint";

        return (
          <li
            key={step.index}
            ref={isActive ? activeRef : null}
            data-index={step.index}
            className={cn(
              "col-span-4 grid grid-cols-subgrid",
              startsTask && "mt-2 border-t border-line pt-1",
            )}
          >
            <button
              type="button"
              onClick={() => onSeek(step.index)}
              className={cn(
                "col-span-4 grid grid-cols-subgrid items-baseline gap-x-2 rounded-sm px-2 py-0.5 text-left transition-colors hover:bg-panel-2",
                isActive && "bg-panel-2",
                step.index > cursor && "opacity-45",
              )}
            >
              <span className="text-faint text-right">{step.index + 1}</span>
              <span className={cn("size-1.5 -translate-y-px self-center rounded-full", meta.dot)} />
              <span className={meta.text}>{step.fn}</span>
              <span className={cn("truncate", isActive ? "text-ink" : "text-muted-foreground")}>
                {step.title}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
