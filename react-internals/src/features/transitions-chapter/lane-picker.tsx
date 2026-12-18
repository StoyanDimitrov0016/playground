import { useState } from "react";

import { CodeBlock } from "~/ui/code-block";
import { cn } from "~/ui/cn";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

interface LaneGroup {
  name: string;
  /** First and last bit, inclusive. */
  from: number;
  to: number;
}

/** The named lanes and lane ranges this chapter talks about, as bits of the 31-bit mask. */
const GROUPS: LaneGroup[] = [
  { name: "SyncLane", from: 1, to: 1 },
  { name: "InputContinuousLane", from: 3, to: 3 },
  { name: "DefaultLane", from: 5, to: 5 },
  { name: "transition lanes", from: 8, to: 17 },
  { name: "deferred lanes", from: 18, to: 21 },
  { name: "retry lanes", from: 22, to: 25 },
  { name: "IdleLane", from: 28, to: 28 },
];

interface Source {
  id: string;
  label: string;
  /** The bit this update lands on. */
  bit: number;
  priority: string;
  loop: "renderRootSync" | "renderRootConcurrent";
  scheduled: string;
  code: string;
}

const SOURCES: Source[] = [
  {
    id: "click",
    label: "click, keydown, input",
    bit: 1,
    priority: "DiscreteEventPriority",
    loop: "renderRootSync",
    scheduled: "rendered in a microtask, right after the event handlers return",
    code: `<button onClick={() => setCount(c => c + 1)}>
// getEventPriority("click") → DiscreteEventPriority (2)
// requestUpdateLane → 2: SyncLane`,
  },
  {
    id: "move",
    label: "mousemove, scroll, wheel",
    bit: 3,
    priority: "ContinuousEventPriority",
    loop: "renderRootSync",
    scheduled: "a Scheduler task at UserBlockingPriority",
    code: `<div onPointerMove={(e) => setPos({ x: e.clientX, y: e.clientY })}>
// getEventPriority("pointermove") → ContinuousEventPriority (8)
// requestUpdateLane → 8: InputContinuousLane`,
  },
  {
    id: "timer",
    label: "setTimeout, fetch().then",
    bit: 5,
    priority: "DefaultEventPriority",
    loop: "renderRootSync",
    scheduled: "a Scheduler task at NormalPriority",
    code: `setTimeout(() => setTime(Date.now()), 1000);
// no event is being dispatched: window.event is undefined
// resolveUpdatePriority → DefaultEventPriority (32): DefaultLane`,
  },
  {
    id: "transition",
    label: "startTransition",
    bit: 8,
    priority: "a transition is running",
    loop: "renderRootConcurrent",
    scheduled: "a Scheduler task at NormalPriority, in 5 ms slices",
    code: `startTransition(() => setQuery(text));
// ReactSharedInternals.T !== null
// requestTransitionLane → 256, the next free transition lane`,
  },
  {
    id: "deferred",
    label: "useDeferredValue",
    bit: 18,
    priority: "the urgent render defers it",
    loop: "renderRootConcurrent",
    scheduled: "a second render, after the urgent one commits",
    code: `const deferred = useDeferredValue(query);
// during an urgent render: returns the old value, then
// requestDeferredLane → 262144, a deferred transition lane`,
  },
];

const BITS = Array.from({ length: 31 }, (_, index) => index);

function groupOf(bit: number): LaneGroup | null {
  return GROUPS.find((group) => bit >= group.from && bit <= group.to) ?? null;
}

/** Pick where an update comes from, and see which bit of the lane mask it gets. */
export function LanePicker() {
  const [sourceId, setSourceId] = useState("click");
  const source = SOURCES.find((item) => item.id === sourceId) ?? SOURCES[0];

  if (!source) {
    return null;
  }

  const group = groupOf(source.bit);

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3">
      <ToggleGroup
        variant="outline"
        size="sm"
        value={[sourceId]}
        onValueChange={([next]) => {
          if (next) {
            setSourceId(next);
          }
        }}
        aria-label="Where the update comes from"
        className="flex flex-wrap"
      >
        {SOURCES.map((item) => (
          <ToggleGroupItem key={item.id} value={item.id}>
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="border-line bg-surface flex flex-col gap-2 rounded-lg border p-3">
        <div className="flex justify-between font-mono text-[10px]">
          <span className="text-faint">bit 0 · most urgent</span>
          <span className="text-faint">bit 30 · least urgent</span>
        </div>
        <ol className="grid grid-cols-31 gap-px" aria-label="The 31 lane bits">
          {BITS.map((bit) => {
            const inGroup = groupOf(bit);
            const on = bit === source.bit;

            return (
              <li
                key={bit}
                title={inGroup ? `${inGroup.name}, bit ${bit}` : `bit ${bit}`}
                className={cn(
                  "h-5 rounded-[2px]",
                  on && "bg-pkg-scheduler",
                  !on && inGroup?.name === group?.name && "bg-pkg-scheduler/30",
                  !on && inGroup && inGroup.name !== group?.name && "bg-line",
                  !on && !inGroup && "bg-panel-2",
                )}
              />
            );
          })}
        </ol>
        <p className="font-mono text-sm">
          <span className="text-pkg-scheduler">{group?.name ?? "a lane"}</span>
          <span className="text-faint">
            {" "}
            · bit {source.bit} · lane = {2 ** source.bit} = 0b{(2 ** source.bit).toString(2)}
          </span>
        </p>
      </div>

      <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_minmax(0,1fr)]">
        <dt className="text-faint font-mono text-xs/5">why this lane</dt>
        <dd className="text-ink">{source.priority}</dd>
        <dt className="text-faint font-mono text-xs/5">render loop</dt>
        <dd className="text-ink font-mono">{source.loop}</dd>
        <dt className="text-faint font-mono text-xs/5">when it runs</dt>
        <dd className="text-muted-foreground">{source.scheduled}</dd>
      </dl>

      <CodeBlock code={source.code} />

      <figcaption className="text-muted-foreground text-sm">
        The lighter cells around the highlighted bit belong to the same group of lanes.
      </figcaption>
    </figure>
  );
}
