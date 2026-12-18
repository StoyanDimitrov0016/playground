import { useState } from "react";

import { StepCaption, StepCode, StepControls } from "~/features/step-through/step-controls";
import { useTreeWalk } from "~/features/tree-walk/use-tree-walk";
import { cn } from "~/ui/cn";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

import {
  LIST_ITEMS,
  SEGMENTS,
  TIMELINE_STEPS,
  TOTAL_TIME,
  type SegmentKind,
  type TimelineScenario,
} from "./slice-timeline-steps";

/** When the thrown-away slices start to look thrown away. */
const DISCARD_SHOWN_AT = 19;

const SEGMENT_CLASS: Record<SegmentKind, string> = {
  event: "bg-pkg-dom/70 text-surface",
  sync: "bg-pkg-reconciler text-surface",
  slice: "bg-pkg-reconciler/45 text-ink",
  browser: "bg-pkg-browser/25 text-muted-foreground",
  discarded:
    "bg-[repeating-linear-gradient(135deg,var(--color-destructive)_0_3px,transparent_3px_7px)] text-ink opacity-70",
};

const LEGEND: Array<{ kind: SegmentKind; label: string }> = [
  { kind: "event", label: "event handler" },
  { kind: "sync", label: "SyncLane render + commit" },
  { kind: "slice", label: "transition slice (list items)" },
  { kind: "browser", label: "browser: paint, input" },
  { kind: "discarded", label: "thrown away" },
];

const INTRO = {
  title: "Press Step",
  text: "The search box from the top of the chapter, with a 15-item list in a transition. Each slice fits about four items.",
};

/** The main thread during a transition: slices, the browser's turns, and an interruption. */
export function SliceTimeline() {
  const [scenario, setScenario] = useState<TimelineScenario>("alone");
  const steps = TIMELINE_STEPS[scenario];
  const walk = useTreeWalk({ total: steps.length, interval: 1800 });
  const step = steps[walk.cursor] ?? null;
  const upTo = step?.upTo ?? 0;
  const total = TOTAL_TIME[scenario];

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3">
      <StepControls
        cursor={walk.cursor}
        total={steps.length}
        onPrev={walk.prev}
        onNext={walk.next}
        onReset={walk.reset}
      >
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[scenario]}
          onValueChange={([next]) => {
            if (next === "alone" || next === "interrupted") {
              setScenario(next);
              walk.reset();
            }
          }}
          aria-label="Whether you type again during the transition"
          className="sm:ml-3"
        >
          <ToggleGroupItem value="alone">type &quot;a&quot;</ToggleGroupItem>
          <ToggleGroupItem value="interrupted">
            type &quot;a&quot;, then &quot;b&quot;
          </ToggleGroupItem>
        </ToggleGroup>
      </StepControls>

      <div className="border-line bg-surface flex flex-col gap-3 rounded-lg border p-3">
        <div>
          <p className="text-faint mb-1 font-mono text-xs">main thread</p>
          <div className="bg-panel-2 relative h-8 overflow-hidden rounded-md">
            {SEGMENTS[scenario]
              .filter((segment) => segment.end <= upTo)
              .map((segment) => {
                const kind =
                  segment.kind === "discarded" && upTo < DISCARD_SHOWN_AT ? "slice" : segment.kind;

                return (
                  <span
                    key={`${segment.kind}-${segment.start}`}
                    title={segment.label}
                    style={{
                      left: `${(segment.start / total) * 100}%`,
                      width: `${((segment.end - segment.start) / total) * 100}%`,
                    }}
                    className={cn(
                      "absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-(--color-surface) font-mono text-[10px] whitespace-nowrap",
                      SEGMENT_CLASS[kind],
                    )}
                  >
                    {segment.end - segment.start >= 3 ? segment.label : null}
                  </span>
                );
              })}
          </div>
          <div className="text-faint mt-1 flex justify-between font-mono text-[10px]">
            <span>0 ms</span>
            <span>{total} ms</span>
          </div>
        </div>

        <div>
          <p className="text-faint mb-1 font-mono text-xs">
            work-in-progress draft of the list: {step?.draft ?? 0} of {LIST_ITEMS} items
          </p>
          <ol className="grid grid-cols-15 gap-1" aria-hidden>
            {Array.from({ length: LIST_ITEMS }, (_, index) => (
              <li
                key={index}
                className={cn(
                  "h-3 rounded-xs",
                  index < (step?.draft ?? 0) && "bg-pkg-reconciler",
                  index >= (step?.draft ?? 0) &&
                    index < (step?.discarded ?? 0) &&
                    SEGMENT_CLASS.discarded,
                  index >= (step?.draft ?? 0) && index >= (step?.discarded ?? 0) && "bg-panel-2",
                )}
              />
            ))}
          </ol>
        </div>

        <dl className="grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-faint">root.pendingLanes</dt>
            <dd className="text-pkg-scheduler">{step?.pendingLanes ?? "0"}</dd>
          </div>
          <div>
            <dt className="text-faint">input on screen</dt>
            <dd className="text-ink">{step?.input ?? '""'}</dd>
          </div>
          <div>
            <dt className="text-faint">list on screen</dt>
            <dd className="text-ink">{step?.list ?? '""'}</dd>
          </div>
        </dl>

        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
          {LEGEND.map((item) => (
            <li key={item.kind} className="text-muted-foreground flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2.5 rounded-xs", SEGMENT_CLASS[item.kind])} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <StepCode code={step?.code ?? null} />
      <StepCaption title={step?.title ?? INTRO.title} text={step?.text ?? INTRO.text} />
    </figure>
  );
}
