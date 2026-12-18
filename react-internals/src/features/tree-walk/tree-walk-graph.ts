import { MarkerType, type Edge, type Node } from "@xyflow/react";

import type { CatalogFiberId } from "~/features/fibers-chapter/catalog-fibers";

import { fiberById, pointerOf, type PointerKind, type WalkStep } from "./walk-steps";

export type WalkFiberState = "waiting" | "begun" | "completed";

export interface WalkFiberData extends Record<string, unknown> {
  label: string;
  tagName: string;
  state: WalkFiberState;
  isCurrent: boolean;
  currentKind: WalkStep["kind"] | null;
}

export type WalkFiberNode = Node<WalkFiberData, "walkFiber">;

export const NODE_WIDTH = 148;
export const NODE_HEIGHT = 40;

const X_GAP = 168;
const Y_GAP = 84;

export const POINTER_COLORS: Record<PointerKind, string> = {
  child: "var(--color-pkg-reconciler)",
  sibling: "var(--color-pkg-scheduler)",
  return: "var(--color-pkg-browser)",
};

function childrenOf(id: CatalogFiberId): CatalogFiberId[] {
  const children: CatalogFiberId[] = [];
  let next = pointerOf(fiberById(id), "child");

  while (next) {
    children.push(next);
    next = pointerOf(fiberById(next), "sibling");
  }

  return children;
}

/** A tidy tree: leaves sit side by side, and each parent is centered over its children. */
function layout(rootId: CatalogFiberId): Map<CatalogFiberId, { x: number; y: number }> {
  const positions = new Map<CatalogFiberId, { x: number; y: number }>();
  let nextLeaf = 0;

  const place = (id: CatalogFiberId, depth: number): number => {
    const children = childrenOf(id);
    let column = nextLeaf;

    if (children.length === 0) {
      nextLeaf += 1;
    } else {
      const columns = children.map((child) => place(child, depth + 1));

      column = ((columns[0] ?? 0) + (columns.at(-1) ?? 0)) / 2;
    }

    positions.set(id, { x: column * X_GAP, y: depth * Y_GAP });

    return column;
  };

  place(rootId, 0);

  return positions;
}

interface BuildTreeWalkGraphOptions {
  rootId: CatalogFiberId;
  steps: WalkStep[];
  /** Index of the step on screen, or -1 before the walk starts. */
  cursor: number;
  shown: PointerKind[];
}

/** Nodes and pointer edges for React Flow, colored by how far the walk has got. */
export function buildTreeWalkGraph({ rootId, steps, cursor, shown }: BuildTreeWalkGraphOptions): {
  nodes: WalkFiberNode[];
  edges: Edge[];
} {
  const positions = layout(rootId);
  const step = steps[cursor] ?? null;
  const done = steps.slice(0, cursor + 1);
  const nodes: WalkFiberNode[] = [];
  const edges: Edge[] = [];

  for (const [id, position] of positions) {
    const fiber = fiberById(id);
    let state: WalkFiberState = "waiting";

    if (done.some((item) => item.id === id && item.kind === "complete")) {
      state = "completed";
    } else if (done.some((item) => item.id === id)) {
      state = "begun";
    }

    nodes.push({
      id,
      type: "walkFiber",
      position,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      draggable: false,
      data: {
        label: fiber.label,
        tagName: fiber.tagName,
        state,
        isCurrent: step?.id === id,
        currentKind: step?.id === id ? step.kind : null,
      },
    });

    for (const kind of ["child", "sibling", "return"] as const) {
      const target = pointerOf(fiber, kind);

      if (!target) {
        continue;
      }

      // The move the walk just made: from `step.from` to `step.id` through this pointer.
      const isLastMove = !!step && step.via === kind && step.from === id && step.id === target;

      if (!shown.includes(kind) && !isLastMove) {
        continue;
      }

      edges.push({
        id: `${id}-${kind}`,
        source: id,
        target,
        sourceHandle: `out-${kind}`,
        targetHandle: `in-${kind}`,
        type: "straight",
        animated: isLastMove,
        style: {
          stroke: POINTER_COLORS[kind],
          strokeWidth: isLastMove ? 2.5 : 1.5,
          ...(kind === "return" ? { strokeDasharray: "4 3" } : {}),
          opacity: !step || isLastMove ? 1 : 0.45,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: POINTER_COLORS[kind],
          width: 14,
          height: 14,
        },
      });
    }
  }

  return { nodes, edges };
}
