import { ChildDeletion, HostText, Placement, type Lanes } from "./constants";
import type { EngineContext } from "./context";
import { elementTypeName, isElement } from "./describe";
import { Fragment } from "./element";
import { createFiberFromElement, createFiberFromText, createWorkInProgress } from "./fiber";
import { fiberName } from "./snapshot";
import type { Fiber, ReactElement } from "./types";

type ChildItem = { kind: "element"; element: ReactElement } | { kind: "text"; text: string };

/**
 * Flattens what a component returned into a list of children.
 * (Real React turns nested arrays and fragments into Fragment fibers; we inline them.)
 */
export function flattenChildren(node: unknown, out: ChildItem[] = []): ChildItem[] {
  if (node === null || node === undefined || typeof node === "boolean") {
    return out;
  }

  if (typeof node === "string" || typeof node === "number") {
    out.push({ kind: "text", text: String(node) });

    return out;
  }

  if (Array.isArray(node)) {
    for (const child of node) {
      flattenChildren(child, out);
    }

    return out;
  }

  if (isElement(node)) {
    if ((node.type as unknown) === Fragment) {
      return flattenChildren(node.props.children, out);
    }

    out.push({ kind: "element", element: node });

    return out;
  }

  throw new Error(`Objects are not valid as a React child (found: ${String(node)}).`);
}

function itemKey(item: ChildItem, index: number): string {
  if (item.kind === "element" && item.element.key) {
    return `key:${item.element.key}`;
  }

  return `index:${index}`;
}

function fiberKey(fiber: Fiber): string {
  if (fiber.key) {
    return `key:${fiber.key}`;
  }

  return `index:${fiber.index}`;
}

function sameType(fiber: Fiber, item: ChildItem): boolean {
  if (item.kind === "text") {
    return fiber.tag === HostText;
  }

  return fiber.type === item.element.type;
}

function label(item: ChildItem): string {
  if (item.kind === "text") {
    return `"${item.text}"`;
  }

  const key = !item.element.key ? "" : ` key="${item.element.key}"`;

  return `<${elementTypeName(item.element.type)}${key}>`;
}

/**
 * ReactChildFiber.js `reconcileChildFibers`: the diff.
 * Compares the NEW elements with the CURRENT child fibers and decides per child:
 * reuse the alternate (same type + key), create a fresh fiber, or delete the old one.
 */
export function reconcileChildFibers(
  ctx: EngineContext,
  returnFiber: Fiber,
  currentFirstChild: Fiber | null,
  newChildren: unknown,
  lanes: Lanes,
): Fiber | null {
  const shouldTrackSideEffects = returnFiber.alternate !== null;
  const items = flattenChildren(newChildren);
  const existing = new Map<string, Fiber>();
  const decisions: string[] = [];

  for (let old = currentFirstChild; old; old = old.sibling) {
    existing.set(fiberKey(old), old);
  }

  let first: Fiber | null = null;
  let previous: Fiber | null = null;
  let lastPlacedIndex = 0;

  for (const [newIndex, item] of items.entries()) {
    const mapKey = itemKey(item, newIndex);
    const matched = existing.get(mapKey) ?? null;
    let fiber: Fiber;

    if (matched && sameType(matched, item)) {
      existing.delete(mapKey);

      const props = item.kind === "text" ? item.text : item.element.props;

      fiber = createWorkInProgress(ctx, matched, props).fiber;
      decisions.push(`${label(item)}: same type and key, **reuse** #${matched.id} as #${fiber.id}`);
    } else {
      fiber =
        item.kind === "text"
          ? createFiberFromText(ctx, item.text, lanes)
          : createFiberFromElement(ctx, item.element, lanes);

      const why = matched ? ` (type changed from ${fiberName(matched)})` : "";

      decisions.push(`${label(item)}: **create** new fiber #${fiber.id}${why}`);
    }

    fiber.index = newIndex;
    fiber.return = returnFiber;
    fiber.sibling = null;

    if (shouldTrackSideEffects) {
      lastPlacedIndex = placeChild(fiber, lastPlacedIndex, decisions);
    }

    if (!previous) {
      first = fiber;
    } else {
      previous.sibling = fiber;
    }

    previous = fiber;
  }

  if (shouldTrackSideEffects) {
    for (const leftover of existing.values()) {
      deleteChild(returnFiber, leftover);
      decisions.push(`${fiberName(leftover)} #${leftover.id}: no match, **delete**`);
    }
  }

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "reconcileChildFibers",
    fiber: returnFiber,
    title: `Diff children of ${fiberName(returnFiber)}: ${items.length} new, ${countFibers(currentFirstChild)} old`,
    detail:
      decisions.length === 0
        ? "No children."
        : `${decisions.map((line) => `- ${line}`).join("\n")}\n\n${shouldTrackSideEffects ? "Side effects are tracked: new or moved fibers get `Placement`, removed ones go to `deletions`." : "**Mount:** side effects are not tracked for these children. Only the top-most new fiber is placed, and its DOM subtree is built off-screen in `completeWork`."}`,
  });

  return first;
}

function placeChild(fiber: Fiber, lastPlacedIndex: number, decisions: string[]): number {
  const current = fiber.alternate;

  if (!current) {
    fiber.flags |= Placement;

    return lastPlacedIndex;
  }

  if (current.index < lastPlacedIndex) {
    fiber.flags |= Placement;
    decisions.push(`#${fiber.id} moved (old index ${current.index}): **Placement**`);

    return lastPlacedIndex;
  }

  return current.index;
}

function deleteChild(returnFiber: Fiber, child: Fiber): void {
  if (!returnFiber.deletions) {
    returnFiber.deletions = [child];
    returnFiber.flags |= ChildDeletion;
  } else {
    returnFiber.deletions.push(child);
  }
}

function countFibers(first: Fiber | null): number {
  let count = 0;

  for (let fiber = first; fiber; fiber = fiber.sibling) {
    count += 1;
  }

  return count;
}

/** ReactChildFiber.js `cloneChildFibers`: used when a parent bails out but children have work. */
export function cloneChildFibers(ctx: EngineContext, workInProgress: Fiber): void {
  const currentChild = workInProgress.child;

  if (!currentChild) {
    return;
  }

  let newChild = createWorkInProgress(ctx, currentChild, currentChild.pendingProps).fiber;

  workInProgress.child = newChild;
  newChild.return = workInProgress;

  let source = currentChild.sibling;

  while (source) {
    const clone = createWorkInProgress(ctx, source, source.pendingProps).fiber;

    newChild.sibling = clone;
    clone.return = workInProgress;
    newChild = clone;
    source = source.sibling;
  }

  newChild.sibling = null;
}
