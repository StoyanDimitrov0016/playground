import { laneName, type Snapshot } from "~/engine";
import { DISPATCHERS } from "~/content/dispatchers";
import { LaneBits } from "~/features/inspector/lane-bits";

import { QueueRow } from "./queue-row";

export interface RuntimeViewProps {
  snapshot: Snapshot | null;
}

export function RuntimeView({ snapshot }: RuntimeViewProps) {
  if (!snapshot) {
    return null;
  }

  const loop = snapshot.eventLoop;
  const parked = snapshot.concurrentQueue.map((entry) => ({
    id: entry.updateId,
    label: `#${entry.updateId} ${entry.action} · fiber #${entry.fiberId}`,
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2 gap-y-1.5">
        <QueueRow label="running now" pkg="browser" items={loop.running ? [loop.running] : []} />
        <QueueRow label="microtasks" pkg="react-reconciler" items={loop.microtasks} />
        <QueueRow label="tasks (scheduler)" pkg="scheduler" items={loop.macrotasks} />
        <QueueRow label="parked updates" pkg="react-reconciler" items={parked} />
      </div>
      <div className="border-line grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2 gap-y-1 border-t pt-3">
        <LaneBits label="pendingLanes" lanes={snapshot.rootPendingLanes} />
        <LaneBits label="renderLanes" lanes={snapshot.renderLanes} />
      </div>
      <dl className="border-line grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1 border-t pt-3 font-mono text-[11px]">
        <dt className="text-faint">ReactSharedInternals.H</dt>
        <dd className={DISPATCHERS[snapshot.dispatcher].tone}>{snapshot.dispatcher}</dd>
        <dt className="text-faint">executionContext</dt>
        <dd className="text-ink">{snapshot.executionContext}</dd>
        <dt className="text-faint">updatePriority</dt>
        <dd className="text-pkg-dom">{laneName(snapshot.currentUpdatePriority)}</dd>
      </dl>
    </div>
  );
}
