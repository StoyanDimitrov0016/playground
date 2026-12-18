import { RotateCcw } from "lucide-react";

import { laneName, type UpdateSnapshot } from "~/engine";

export interface UpdateChainProps {
  label: string;
  updates: UpdateSnapshot[];
  circular: boolean;
}

/** A queue of updates. Hook `queue.pending` is circular: it points at the LAST update. */
export function UpdateChain({ label, updates, circular }: UpdateChainProps) {
  if (updates.length === 0) {
    return (
      <div className="text-faint font-mono text-[11px]">
        {label}: <span>null</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="text-muted-foreground flex items-center gap-1 font-mono text-[11px]">
        {label}
        {circular ? (
          <span className="text-faint flex items-center gap-1">
            <RotateCcw className="size-3" /> circular, points at #{updates.at(-1)?.id}
          </span>
        ) : null}
      </div>
      <ol className="flex flex-wrap items-center gap-1">
        {updates.map((update, index) => (
          <li key={update.id} className="flex items-center gap-1">
            {index > 0 ? <span className="text-faint">→</span> : null}
            <span
              className="border-pkg-scheduler/40 bg-pkg-scheduler/10 text-ink rounded-sm border px-1.5 py-0.5 font-mono text-[11px]"
              title={laneName(update.lane)}
            >
              <span className="text-pkg-scheduler">#{update.id}</span> {update.action}
              {update.eagerState ? (
                <span className="text-faint"> ⇒ {update.eagerState}</span>
              ) : null}
            </span>
          </li>
        ))}
        {circular && updates.length > 0 ? <span className="text-faint">↺</span> : null}
      </ol>
    </div>
  );
}
