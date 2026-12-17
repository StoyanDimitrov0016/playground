import type { NodeProps } from "@xyflow/react";

import type { TreeLabelNode as TreeLabelNodeType } from "./build-fiber-graph";

/** The heading above each tree on the canvas. */
export function TreeLabelNode({ data }: NodeProps<TreeLabelNodeType>) {
  return (
    <div className="pointer-events-none whitespace-nowrap">
      <div className="text-ink text-base font-semibold">{data.title}</div>
      <div className="text-faint font-mono text-xs">{data.caption}</div>
    </div>
  );
}
