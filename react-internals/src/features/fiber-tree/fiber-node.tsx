import { Handle, Position, type NodeProps } from "@xyflow/react";

import { flagNames, HostComponent, HostText } from "~/engine";
import { cn } from "~/ui/cn";

import type { FiberNode as FiberNodeType } from "./build-fiber-graph";

const FLAG_LETTERS: Record<string, { letter: string; meaning: string }> = {
  Placement: { letter: "P", meaning: "insert or move its DOM node" },
  Update: { letter: "U", meaning: "update its DOM node or run a layout effect" },
  ChildDeletion: { letter: "D", meaning: "delete a child" },
  Passive: { letter: "E", meaning: "run a useEffect" },
};

const HIDDEN_HANDLE = "!pointer-events-none !opacity-0";

/** One fiber on the canvas: its name, id, pending jobs and pending updates. */
export function FiberNode({ data }: NodeProps<FiberNodeType>) {
  const { fiber, isFocus, isWorkInProgress, isShared, isSelected, isLinked } = data;
  const isHost = fiber.tag === HostComponent || fiber.tag === HostText;
  const label = fiber.tag === HostComponent ? `<${fiber.name}>` : fiber.name;
  const flags = flagNames(fiber.flags).filter((flag) => FLAG_LETTERS[flag]);
  const hasOwnWork = fiber.lanes !== 0;
  const hasChildWork = fiber.childLanes !== 0;

  return (
    <div
      className={cn(
        "bg-panel-2 relative flex size-full cursor-pointer flex-col justify-center rounded-lg border px-3 transition-colors",
        isShared ? "border-line border-dashed opacity-60" : "border-line",
        isLinked && "border-pkg-reconciler",
        isFocus && "border-pkg-reconciler ring-pkg-reconciler/30 ring-4",
        isSelected && "border-ink bg-[#252830]",
        isWorkInProgress && "outline-pkg-reconciler/60 outline-dashed outline-offset-4",
      )}
    >
      <Handle type="target" position={Position.Top} className={HIDDEN_HANDLE} />
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "truncate font-mono text-[12.5px] font-medium",
            isHost ? "text-pkg-dom" : "text-ink",
            fiber.tag === HostText && "italic",
          )}
        >
          {label}
        </span>
        <span className="ml-auto flex gap-0.5">
          {flags.map((flag) => (
            <span
              key={flag}
              title={FLAG_LETTERS[flag]?.meaning}
              className="bg-pkg-reconciler/25 text-pkg-reconciler grid size-4 place-items-center rounded-sm font-mono text-[10px] font-semibold"
            >
              {FLAG_LETTERS[flag]?.letter}
            </span>
          ))}
        </span>
      </div>
      <div className="text-faint flex items-center font-mono text-[11px]">
        #{fiber.id}
        {fiber.alternateId ? ` ⇄ #${fiber.alternateId}` : ""}
        {hasOwnWork || hasChildWork ? (
          <span
            title={hasOwnWork ? "an update is waiting here" : "an update is waiting below"}
            className={cn(
              "ml-auto size-2 rounded-full",
              hasOwnWork ? "bg-pkg-scheduler" : "border-pkg-scheduler border",
            )}
          />
        ) : null}
      </div>
      <Handle type="source" position={Position.Bottom} className={HIDDEN_HANDLE} />
    </div>
  );
}
