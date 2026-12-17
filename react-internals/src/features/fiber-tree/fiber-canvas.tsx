import { Background, BackgroundVariant, Controls, ReactFlow, type NodeTypes } from "@xyflow/react";
import { X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import type { FiberSnapshot } from "~/engine";
import { cn } from "~/ui/cn";
import { Popover, PopoverAnchor, PopoverClose, PopoverContent } from "~/ui/popover";

import { buildFiberGraph, parseNodeKey, type TreeSide } from "./build-fiber-graph";
import { FiberNode } from "./fiber-node";
import { TreeLabelNode } from "./tree-label-node";
import { useFitOnNewTree } from "./use-fit-on-new-tree";
import { useNodeAnchor } from "./use-node-anchor";

const NODE_TYPES: NodeTypes = { fiber: FiberNode, treeLabel: TreeLabelNode };

export interface FiberCanvasProps {
  fibers: Record<number, FiberSnapshot>;
  currentRootId: number | null;
  alternateRootId: number | null;
  inProgress: boolean;
  workInProgressId: number | null;
  focusId: number | null;
  selectedKey: string | null;
  onSelectKey: (key: string | null) => void;
  renderDetails: (fiber: FiberSnapshot, side: TreeSide) => ReactNode;
  className?: string;
}

/**
 * Both fiber trees on a canvas you can drag around. Clicking a fiber opens its details in a
 * pop-up that stays pinned to the fiber while you pan.
 */
export function FiberCanvas({
  fibers,
  currentRootId,
  alternateRootId,
  inProgress,
  workInProgressId,
  focusId,
  selectedKey,
  onSelectKey,
  renderDetails,
  className,
}: FiberCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const anchorRef = useNodeAnchor({ containerRef, nodeKey: selectedKey });
  const graph = buildFiberGraph({
    fibers,
    currentRootId,
    alternateRootId,
    inProgress,
    workInProgressId,
    focusId,
    selectedKey,
    hoveredKey,
  });
  const { onInit } = useFitOnNewTree({ signal: graph.shapeKey });
  const selected = !selectedKey ? null : parseNodeKey(selectedKey);
  const selectedFiber = !selected ? null : (fibers[selected.fiberId] ?? null);

  return (
    <div ref={containerRef} className={cn("fiber-canvas relative", className)}>
      <ReactFlow
        nodes={graph.nodes}
        edges={graph.edges}
        nodeTypes={NODE_TYPES}
        onInit={onInit}
        onNodeClick={(_, node) => {
          if (node.type === "fiber") {
            onSelectKey(node.id === selectedKey ? null : node.id);
          }
        }}
        onNodeMouseEnter={(_, node) => setHoveredKey(node.type === "fiber" ? node.id : null)}
        onNodeMouseLeave={() => setHoveredKey(null)}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        zoomOnScroll={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        minZoom={0.3}
        maxZoom={1.6}
        fitView
        fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} />
        <Controls showInteractive={false} position="bottom-right" />
      </ReactFlow>

      <Popover
        open={!!selectedFiber}
        onOpenChange={(open) => {
          if (!open) {
            onSelectKey(null);
          }
        }}
      >
        <PopoverAnchor virtualRef={anchorRef} />
        {selectedFiber && selected ? (
          <PopoverContent
            side="right"
            align="start"
            updatePositionStrategy="always"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <header className="border-line flex items-center gap-2 border-b px-4 py-2.5">
              <span className="text-ink font-mono text-sm font-medium">{selectedFiber.name}</span>
              <span className="text-faint font-mono text-xs">
                #{selectedFiber.id} · {selected.side === "current" ? "on screen" : "draft"}
              </span>
              <PopoverClose aria-label="Close" className="text-faint hover:text-ink ml-auto">
                <X className="size-4" />
              </PopoverClose>
            </header>
            <div className="min-h-0 flex-1 overflow-auto p-4">
              {renderDetails(selectedFiber, selected.side)}
            </div>
          </PopoverContent>
        ) : null}
      </Popover>
    </div>
  );
}
