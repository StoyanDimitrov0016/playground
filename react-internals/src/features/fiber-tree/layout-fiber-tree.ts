import type { FiberSnapshot } from "~/engine";

export interface TreeNode {
  id: number;
  fiber: FiberSnapshot;
  depth: number;
  /** Left edge. */
  x: number;
  width: number;
  y: number;
  parentId: number | null;
}

export interface TreeEdge {
  fromId: number;
  toId: number;
}

export interface TreeLayout {
  nodes: TreeNode[];
  edges: TreeEdge[];
  width: number;
  height: number;
}

export interface LayoutFiberTreeOptions {
  fibers: Record<number, FiberSnapshot>;
  rootId: number | null;
  /** Text fibers can be narrower than components, so each fiber gets its own width. */
  widthOf: (fiber: FiberSnapshot) => number;
  nodeHeight: number;
  gapX: number;
  gapY: number;
}

const EMPTY: TreeLayout = { nodes: [], edges: [], width: 0, height: 0 };

/** Children of a fiber: follow `child`, then the `sibling` chain. */
export function childrenOf(
  fibers: Record<number, FiberSnapshot>,
  fiber: FiberSnapshot,
): FiberSnapshot[] {
  const children: FiberSnapshot[] = [];
  const seen = new Set<number>();
  let next = fiber.childId === null ? null : (fibers[fiber.childId] ?? null);

  while (next && !seen.has(next.id)) {
    seen.add(next.id);
    children.push(next);
    next = next.siblingId === null ? null : (fibers[next.siblingId] ?? null);
  }

  return children;
}

/**
 * A simple tidy tree: leaves are laid out left to right, parents are centered
 * above their children, depth goes down.
 */
export function layoutFiberTree({
  fibers,
  rootId,
  widthOf,
  nodeHeight,
  gapX,
  gapY,
}: LayoutFiberTreeOptions): TreeLayout {
  const root = rootId === null ? null : (fibers[rootId] ?? null);

  if (!root) {
    return EMPTY;
  }

  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];
  const visited = new Set<number>();
  let nextLeafX = 0;
  let maxDepth = 0;

  /** Places a fiber and its subtree; returns the fiber's horizontal center. */
  const place = (fiber: FiberSnapshot, depth: number, parentId: number | null): number => {
    visited.add(fiber.id);
    maxDepth = Math.max(maxDepth, depth);

    const width = widthOf(fiber);
    const node: TreeNode = {
      id: fiber.id,
      fiber,
      depth,
      x: 0,
      width,
      y: depth * (nodeHeight + gapY),
      parentId,
    };
    const children = childrenOf(fibers, fiber).filter((child) => !visited.has(child.id));

    nodes.push(node);

    if (parentId !== null) {
      edges.push({ fromId: parentId, toId: fiber.id });
    }

    if (children.length === 0) {
      node.x = nextLeafX;
      nextLeafX += width + gapX;

      return node.x + width / 2;
    }

    const centers = children.map((child) => place(child, depth + 1, fiber.id));
    const first = centers[0] ?? 0;
    const last = centers.at(-1) ?? first;
    const center = (first + last) / 2;

    node.x = center - width / 2;

    return center;
  };

  place(root, 0, null);

  const left = Math.min(...nodes.map((node) => node.x));
  const right = Math.max(...nodes.map((node) => node.x + node.width));

  return {
    nodes,
    edges,
    width: right - left,
    height: (maxDepth + 1) * (nodeHeight + gapY) - gapY,
  };
}

/** Ids of every fiber reachable from a root through child/sibling pointers. */
export function reachableIds(
  fibers: Record<number, FiberSnapshot>,
  rootId: number | null,
): Set<number> {
  const ids = new Set<number>();
  const stack = rootId === null ? [] : [rootId];

  while (stack.length > 0) {
    const id = stack.pop();

    if (id === undefined || ids.has(id)) {
      continue;
    }

    const fiber = fibers[id];

    if (!fiber) {
      continue;
    }

    ids.add(id);

    for (const next of [fiber.childId, fiber.siblingId]) {
      if (next !== null) {
        stack.push(next);
      }
    }
  }

  return ids;
}
