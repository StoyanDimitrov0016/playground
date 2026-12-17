import {
  FunctionComponent,
  HostComponent,
  HostRoot,
  HostText,
  NoFlags,
  NoLanes,
  type Lanes,
  type WorkTag,
} from "./constants";
import type { EngineContext } from "./context";
import type { ElementType, Fiber, ReactElement } from "./types";

/** ReactFiber.js `createFiber` (FiberNode constructor). */
export function createFiber(
  ctx: EngineContext,
  tag: WorkTag,
  pendingProps: unknown,
  key: string | null,
): Fiber {
  const fiber: Fiber = {
    id: ctx.nextFiberId,
    tag,
    key,
    type: null,
    stateNode: null,

    return: null,
    child: null,
    sibling: null,
    index: 0,

    pendingProps,
    memoizedProps: null,
    memoizedState: null,
    updateQueue: null,

    flags: NoFlags,
    subtreeFlags: NoFlags,
    deletions: null,

    lanes: NoLanes,
    childLanes: NoLanes,

    alternate: null,
  };

  ctx.nextFiberId += 1;

  return fiber;
}

export function createHostRootFiber(ctx: EngineContext): Fiber {
  return createFiber(ctx, HostRoot, null, null);
}

/**
 * ReactFiber.js `createWorkInProgress`: double buffering.
 * Every fiber has at most two versions: `current` (what is on screen) and its `alternate`.
 * The alternate object is REUSED between renders instead of allocating a new one.
 */
export function createWorkInProgress(
  ctx: EngineContext,
  current: Fiber,
  pendingProps: unknown,
): { fiber: Fiber; reused: boolean } {
  let workInProgress = current.alternate;
  let reused = true;

  if (!workInProgress) {
    workInProgress = createFiber(ctx, current.tag, pendingProps, current.key);
    workInProgress.type = current.type;
    workInProgress.stateNode = current.stateNode;
    workInProgress.alternate = current;
    current.alternate = workInProgress;
    reused = false;
  } else {
    workInProgress.pendingProps = pendingProps;
    workInProgress.type = current.type;
    workInProgress.flags = NoFlags;
    workInProgress.subtreeFlags = NoFlags;
    workInProgress.deletions = null;
  }

  workInProgress.childLanes = current.childLanes;
  workInProgress.lanes = current.lanes;

  workInProgress.child = current.child;
  workInProgress.memoizedProps = current.memoizedProps;
  workInProgress.memoizedState = current.memoizedState;
  workInProgress.updateQueue = current.updateQueue;

  workInProgress.sibling = current.sibling;
  workInProgress.index = current.index;

  return { fiber: workInProgress, reused };
}

export function createFiberFromElement(
  ctx: EngineContext,
  element: ReactElement,
  lanes: Lanes,
): Fiber {
  const tag = typeof element.type === "function" ? FunctionComponent : HostComponent;
  const fiber = createFiber(ctx, tag, element.props, element.key);

  fiber.type = element.type as ElementType;
  fiber.lanes = lanes;

  return fiber;
}

export function createFiberFromText(ctx: EngineContext, text: string, lanes: Lanes): Fiber {
  const fiber = createFiber(ctx, HostText, text, null);

  fiber.lanes = lanes;

  return fiber;
}
