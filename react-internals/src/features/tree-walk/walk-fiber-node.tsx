import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Check } from "lucide-react";

import { cn } from "~/ui/cn";

import type { WalkFiberNode as WalkFiberNodeType } from "./tree-walk-graph";

const HIDDEN_HANDLE = "!pointer-events-none !opacity-0";

// `child` leaves from the bottom and `return` comes back into it, side by side, so the two
// arrows between a parent and its child never sit on top of each other.
const LEFT = { left: "38%" };
const RIGHT = { left: "62%" };

/** One fiber of the walk: waiting, begun (on the way down) or completed (on the way up). */
export function WalkFiberNode({ data }: NodeProps<WalkFiberNodeType>) {
  const { label, state, isCurrent, currentKind } = data;

  return (
    <div
      className={cn(
        "relative flex size-full items-center justify-center gap-1.5 rounded-lg border px-2 font-mono text-xs transition-colors",
        state === "waiting" && "border-line bg-panel-2 text-muted-foreground",
        state === "begun" && "border-pkg-reconciler bg-pkg-reconciler/10 text-ink",
        state === "completed" && "border-pkg-dom/60 bg-pkg-dom/10 text-ink",
        isCurrent && "ring-4",
        isCurrent && currentKind === "begin" && "ring-pkg-reconciler/35",
        isCurrent && currentKind === "complete" && "ring-pkg-dom/35",
      )}
    >
      <Handle
        id="in-child"
        type="target"
        position={Position.Top}
        style={LEFT}
        className={HIDDEN_HANDLE}
      />
      <Handle
        id="out-return"
        type="source"
        position={Position.Top}
        style={RIGHT}
        className={HIDDEN_HANDLE}
      />
      <Handle id="in-sibling" type="target" position={Position.Left} className={HIDDEN_HANDLE} />
      <span className="truncate">{label}</span>
      {state === "completed" ? (
        <Check aria-label="completed" className="text-pkg-dom size-3 shrink-0" />
      ) : null}
      <Handle id="out-sibling" type="source" position={Position.Right} className={HIDDEN_HANDLE} />
      <Handle
        id="out-child"
        type="source"
        position={Position.Bottom}
        style={LEFT}
        className={HIDDEN_HANDLE}
      />
      <Handle
        id="in-return"
        type="target"
        position={Position.Bottom}
        style={RIGHT}
        className={HIDDEN_HANDLE}
      />
    </div>
  );
}
