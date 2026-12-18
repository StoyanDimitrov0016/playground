import { useState } from "react";

import { DISPATCHERS } from "~/content/dispatchers";
import type { DispatcherName } from "~/engine/context";
import { cn } from "~/ui/cn";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

interface Moment {
  id: string;
  label: string;
  dispatcher: DispatcherName;
  /** What `useState(0)` would do if it were called right now. */
  useState: string;
  /** What happens to Counter's list of hook objects. */
  list: string;
}

const MOMENTS: Moment[] = [
  {
    id: "before",
    label: "Before any render",
    dispatcher: "ContextOnlyDispatcher",
    useState: "throws “Invalid hook call”: nobody is rendering.",
    list: "Counter has no fiber yet, so there is no list.",
  },
  {
    id: "mount",
    label: "First render",
    dispatcher: "HooksDispatcherOnMount",
    useState: "creates hook object #0 with 0, plus a queue and a bound setCount.",
    list: "fiber.memoizedState → #0 (count: 0) → null",
  },
  {
    id: "idle",
    label: "A click",
    dispatcher: "ContextOnlyDispatcher",
    useState: "throws: an event handler is not a render.",
    list: "setCount(c => c + 1) adds an update to #0's queue. The value is still 0.",
  },
  {
    id: "update",
    label: "Next render",
    dispatcher: "HooksDispatcherOnUpdate",
    useState: "takes hook object #0, applies the queued update, returns 1.",
    list: "fiber.memoizedState → #0 (count: 1) → null",
  },
  {
    id: "rerender",
    label: "setState while rendering",
    dispatcher: "HooksDispatcherOnRerender",
    useState: "takes #0 again and applies the update queued during this same render.",
    list: "React calls Counter again at once, before moving on. Nothing reaches the screen in between.",
  },
  {
    id: "after",
    label: "After the render",
    dispatcher: "ContextOnlyDispatcher",
    useState: "throws again, until the next render installs a dispatcher.",
    list: "The list stays on the fiber, waiting for the next render.",
  },
];

/** One component's life, and which dispatcher `ReactSharedInternals.H` holds at each moment. */
export function DispatcherTimeline() {
  const [momentId, setMomentId] = useState("mount");
  const moment = MOMENTS.find((item) => item.id === momentId);

  if (!moment) {
    return null;
  }

  return (
    <figure className="border-line bg-panel flex flex-col gap-4 rounded-xl border p-4">
      <ToggleGroup
        variant="outline"
        size="sm"
        value={[momentId]}
        onValueChange={([value]) => {
          // Pressing the selected moment again empties the group; keep the current one.
          if (value) {
            setMomentId(value);
          }
        }}
        aria-label="Moment in Counter's life"
        className="flex flex-wrap"
      >
        {MOMENTS.map((item) => (
          <ToggleGroupItem key={item.id} value={item.id}>
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <ol aria-hidden className="flex gap-1">
        {MOMENTS.map((item) => (
          <li
            key={item.id}
            className={cn(
              "h-1.5 flex-1 rounded-full bg-current opacity-30",
              DISPATCHERS[item.dispatcher].tone,
              item.id === momentId && "opacity-100",
            )}
          />
        ))}
      </ol>

      <dl className="border-line bg-surface grid min-h-44 content-start gap-x-4 gap-y-1 rounded-lg border p-4 text-sm wrap-anywhere sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-y-3">
        <dt className="text-faint font-mono text-xs/5">ReactSharedInternals.H</dt>
        <dd className={cn("font-mono font-medium", DISPATCHERS[moment.dispatcher].tone)}>
          {moment.dispatcher}
        </dd>
        <dt className="text-faint font-mono text-xs/5">useState(0)</dt>
        <dd className="text-ink">{moment.useState}</dd>
        <dt className="text-faint font-mono text-xs/5">Counter&apos;s list</dt>
        <dd className="text-muted-foreground">{moment.list}</dd>
      </dl>

      <figcaption className="text-muted-foreground text-sm">
        The bar shows which dispatcher each moment uses. Outside a render it is always the one that
        throws.
      </figcaption>
    </figure>
  );
}
