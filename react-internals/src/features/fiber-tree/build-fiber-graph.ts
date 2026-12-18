import type { Edge, Node } from "@xyflow/react";

import { HostText, type FiberSnapshot } from "~/engine";

import { layoutFiberTree, reachableIds } from "./layout-fiber-tree";

export const FIBER_NODE_WIDTH = 136;
const TEXT_NODE_WIDTH = 100;
export const FIBER_NODE_HEIGHT = 46;

const GAP_X = 18;
const GAP_Y = 30;
const TREE_GAP = 64;
const LABEL_HEIGHT = 56;
const LABEL_WIDTH = 260;

export type TreeSide = "current" | "draft";

export interface FiberNodeData extends Record<string, unknown> {
  fiber: FiberSnapshot;
  side: TreeSide;
  isFocus: boolean;
  isWorkInProgress: boolean;
  /** In the draft tree, but still the very object the screen uses: not cloned yet. */
  isShared: boolean;
  isSelected: boolean;
  /** The twin of the hovered fiber, in the other tree. */
  isLinked: boolean;
}

export interface TreeLabelData extends Record<string, unknown> {
  title: string;
  caption: string;
}

export type FiberNode = Node<FiberNodeData, "fiber">;
export type TreeLabelNode = Node<TreeLabelData, "treeLabel">;
export type GraphNode = FiberNode | TreeLabelNode;

export interface BuildFiberGraphOptions {
  fibers: Record<number, FiberSnapshot>;
  currentRootId: number | null;
  alternateRootId: number | null;
  /** True while the alternate tree is a draft being built (render or commit in progress). */
  inProgress: boolean;
  workInProgressId: number | null;
  focusId: number | null;
  selectedKey: string | null;
  hoveredKey: string | null;
}

export interface FiberGraph {
  nodes: GraphNode[];
  edges: Edge[];
  /** Changes only when the overall shape changes: a tree appears, starts growing, or swaps. */
  shapeKey: string;
}

export function nodeKey(side: TreeSide, fiberId: number): string {
  return `${side}:${fiberId}`;
}

export function parseNodeKey(key: string): { side: TreeSide; fiberId: number } | null {
  const [side, id] = key.split(":");

  if ((side !== "current" && side !== "draft") || !id) {
    return null;
  }

  return { side, fiberId: Number(id) };
}

/** Which fiber in the other tree is the hovered one's twin. */
function linkedKey(
  fibers: Record<number, FiberSnapshot>,
  hoveredKey: string | null,
): string | null {
  const hovered = !hoveredKey ? null : parseNodeKey(hoveredKey);

  if (!hovered) {
    return null;
  }

  const otherSide: TreeSide = hovered.side === "current" ? "draft" : "current";
  const twinId = fibers[hovered.fiberId]?.alternateId ?? null;

  return !twinId ? null : nodeKey(otherSide, twinId);
}

/** Both trees on one canvas: the tree on screen on top, the other one below it. */
export function buildFiberGraph({
  fibers,
  currentRootId,
  alternateRootId,
  inProgress,
  workInProgressId,
  focusId,
  selectedKey,
  hoveredKey,
}: BuildFiberGraphOptions): FiberGraph {
  const nodes: GraphNode[] = [];
  const edges: Edge[] = [];
  const currentIds = reachableIds(fibers, currentRootId);
  const linked = linkedKey(fibers, hoveredKey);
  const trees: Array<{ side: TreeSide; rootId: number | null; title: string; caption: string }> = [
    { side: "current", rootId: currentRootId, title: "On screen", caption: "current" },
    {
      side: "draft",
      rootId: alternateRootId,
      title: inProgress ? "Draft" : "Spare copy",
      caption: inProgress ? "work-in-progress" : "alternate, reused by the next render",
    },
  ];

  // The trees are stacked: the canvas is wider than tall, and trees are wider than deep.
  let offsetY = 0;

  for (const tree of trees) {
    const layout = layoutFiberTree({
      fibers,
      rootId: tree.rootId,
      widthOf: (fiber) => (fiber.tag === HostText ? TEXT_NODE_WIDTH : FIBER_NODE_WIDTH),
      nodeHeight: FIBER_NODE_HEIGHT,
      gapX: GAP_X,
      gapY: GAP_Y,
    });

    if (layout.nodes.length === 0) {
      continue;
    }

    const root = layout.nodes.find((item) => item.parentId === null) ?? layout.nodes[0];

    nodes.push({
      id: `label:${tree.side}`,
      type: "treeLabel",
      position: { x: root?.x ?? 0, y: offsetY },
      data: { title: tree.title, caption: tree.caption },
      width: LABEL_WIDTH,
      height: LABEL_HEIGHT - 16,
      draggable: false,
      selectable: false,
    });

    for (const item of layout.nodes) {
      const key = nodeKey(tree.side, item.id);

      nodes.push({
        id: key,
        type: "fiber",
        position: { x: item.x, y: offsetY + LABEL_HEIGHT + item.y },
        width: item.width,
        height: FIBER_NODE_HEIGHT,
        draggable: false,
        data: {
          fiber: item.fiber,
          side: tree.side,
          isFocus: item.id === focusId,
          isWorkInProgress: tree.side === "draft" && item.id === workInProgressId,
          isShared: tree.side === "draft" && currentIds.has(item.id),
          isSelected: key === selectedKey,
          isLinked: key === linked,
        },
      });
    }

    for (const edge of layout.edges) {
      edges.push({
        id: `${tree.side}:${edge.fromId}-${edge.toId}`,
        source: nodeKey(tree.side, edge.fromId),
        target: nodeKey(tree.side, edge.toId),
        type: "smoothstep",
        selectable: false,
        className:
          tree.side === "draft" && currentIds.has(edge.toId) ? "fiber-edge-shared" : "fiber-edge",
      });
    }

    offsetY += LABEL_HEIGHT + layout.height + TREE_GAP;
  }

  const draftSize = nodes.filter(
    (node) => node.type === "fiber" && node.data.side === "draft",
  ).length;

  return {
    nodes,
    edges,
    shapeKey: `${currentRootId ?? ""}|${alternateRootId ?? ""}|${draftSize > 1 ? "full" : "root"}`,
  };
}
