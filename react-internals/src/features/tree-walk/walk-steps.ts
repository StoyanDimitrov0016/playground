import {
  CATALOG_FIBERS,
  type CatalogFiber,
  type CatalogFiberId,
} from "~/features/fibers-chapter/catalog-fibers";

export type PointerKind = "child" | "sibling" | "return";

export interface WalkStep {
  kind: "begin" | "complete";
  id: CatalogFiberId;
  /** The fiber the walk came from, and the pointer it followed. Null on the first step. */
  from: CatalogFiberId | null;
  via: PointerKind | null;
}

export function fiberById(id: CatalogFiberId): CatalogFiber {
  const fiber = CATALOG_FIBERS.find((item) => item.id === id);

  if (!fiber) {
    throw new Error(`Unknown fiber ${id}`);
  }

  return fiber;
}

/** Reads one pointer field of a catalog fiber, the same `child`/`sibling`/`return` the Fibers chapter shows. */
export function pointerOf(fiber: CatalogFiber, kind: PointerKind): CatalogFiberId | null {
  const field = fiber.fields.find((item) => item.name === kind);

  if (!field || field.value.kind !== "fiber") {
    return null;
  }

  return field.value.id;
}

/**
 * The order React's work loop visits the fibers: begin on the way down through `child`, complete
 * on the way up. After completing a fiber it moves to the `sibling`, or follows `return` and
 * completes the parent. Mirrors `performUnitOfWork` and `completeUnitOfWork`.
 */
export function buildWalkSteps(rootId: CatalogFiberId): WalkStep[] {
  const steps: WalkStep[] = [];
  let next: WalkStep | null = { kind: "begin", id: rootId, from: null, via: null };

  while (next) {
    steps.push(next);

    const current: WalkStep = next;
    const fiber = fiberById(current.id);

    next = null;

    if (current.kind === "begin") {
      const child = pointerOf(fiber, "child");

      if (child) {
        next = { kind: "begin", id: child, from: current.id, via: "child" };
      } else {
        // No child: the walk turns around and completes this fiber.
        next = { kind: "complete", id: current.id, from: current.id, via: null };
      }

      continue;
    }

    const sibling = pointerOf(fiber, "sibling");
    const parent = pointerOf(fiber, "return");

    if (sibling) {
      next = { kind: "begin", id: sibling, from: current.id, via: "sibling" };
    } else if (parent) {
      next = { kind: "complete", id: parent, from: current.id, via: "return" };
    }
  }

  return steps;
}

export const WALK_STEPS = buildWalkSteps("root");
