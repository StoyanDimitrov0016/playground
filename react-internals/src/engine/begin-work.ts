import { cloneChildFibers, reconcileChildFibers } from "./child-fiber";
import {
  FunctionComponent,
  HostComponent,
  HostRoot,
  HostText,
  includesSomeLane,
  laneName,
  NoLanes,
  Passive,
  Update,
  type Lanes,
} from "./constants";
import type { EngineContext } from "./context";
import { describe } from "./describe";
import { renderWithHooks } from "./hooks";
import { fiberName } from "./snapshot";
import type { Fiber, FunctionComponentType, HostRootUpdateQueue, Props, RootState } from "./types";

/** react-dom host config `shouldSetTextContent`: a lone string child becomes `textContent`. */
export function shouldSetTextContent(props: Props): boolean {
  return typeof props.children === "string" || typeof props.children === "number";
}

/**
 * ReactFiberBeginWork.js `beginWork`: "what does this fiber want to render?"
 * Returns the next fiber to work on (its first child), or null when going down stops.
 */
export function beginWork(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
  renderLanes: Lanes,
): Fiber | null {
  const name = fiberName(workInProgress);

  if (current) {
    const propsUnchanged = current.memoizedProps === workInProgress.pendingProps;
    const hasOwnWork = includesSomeLane(workInProgress.lanes, renderLanes);

    if (propsUnchanged && !hasOwnWork) {
      return bailoutOnAlreadyFinishedWork(ctx, workInProgress, renderLanes);
    }

    ctx.didReceiveUpdate = !propsUnchanged;

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "beginWork",
      fiber: workInProgress,
      title: `beginWork(${name}): must render`,
      detail: `${propsUnchanged ? "Props are the same object, " : "**Props are a new object** (`oldProps !== newProps`), "}${hasOwnWork ? `and the fiber has its own pending work (\`fiber.lanes\` has ${laneName(workInProgress.lanes & renderLanes)}).` : "so it has to be called again."}`,
    });
  } else {
    ctx.didReceiveUpdate = false;

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "beginWork",
      fiber: workInProgress,
      title: `beginWork(${name}): first mount`,
      detail: "No `current` fiber exists, so there is nothing to compare against.",
    });
  }

  workInProgress.lanes = NoLanes;

  switch (workInProgress.tag) {
    case HostRoot: {
      return updateHostRoot(ctx, current, workInProgress, renderLanes);
    }
    case FunctionComponent: {
      return updateFunctionComponent(ctx, current, workInProgress, renderLanes);
    }
    case HostComponent: {
      return updateHostComponent(ctx, current, workInProgress, renderLanes);
    }
    case HostText: {
      return null;
    }
    default: {
      throw new Error(`Unknown fiber tag ${workInProgress.tag}`);
    }
  }
}

function bailoutOnAlreadyFinishedWork(
  ctx: EngineContext,
  workInProgress: Fiber,
  renderLanes: Lanes,
): Fiber | null {
  const name = fiberName(workInProgress);

  if (!includesSomeLane(workInProgress.childLanes, renderLanes)) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "bailoutOnAlreadyFinishedWork",
      fiber: workInProgress,
      tone: "bailout",
      title: `Bailout: skip ${name} and its whole subtree`,
      detail: `Same props object, no own lanes, and \`childLanes\` has nothing for this render. The component is **not called**. The work-in-progress fiber keeps pointing at the current children, so the two trees **share** that subtree.`,
    });

    return null;
  }

  cloneChildFibers(ctx, workInProgress);

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "bailoutOnAlreadyFinishedWork",
    fiber: workInProgress,
    tone: "bailout",
    title: `Bailout: skip ${name}, but descend (childLanes = ${laneName(workInProgress.childLanes)})`,
    detail: `${name} is **not called**: same props object and no own update. But a descendant has an update (\`childLanes\`), so its direct children are cloned (\`cloneChildFibers\`) and the work loop goes down into them.`,
  });

  return workInProgress.child;
}

function updateHostRoot(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
  renderLanes: Lanes,
): Fiber | null {
  const queue = workInProgress.updateQueue as HostRootUpdateQueue;
  const previous = workInProgress.memoizedState as RootState | null;
  let state: RootState = previous ?? { element: null };

  for (const update of queue.pending) {
    state = { element: update.element };
  }

  const processed = queue.pending.length;

  queue.pending = [];
  workInProgress.memoizedState = state;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "updateHostRoot",
    fiber: workInProgress,
    title:
      processed > 0
        ? `Process root.render(${describe(state.element)})`
        : `HostRoot: element unchanged`,
    detail: "The HostRoot's state is `{ element }`, which is what you passed to `root.render()`.",
  });

  if (previous && previous.element === state.element) {
    return bailoutOnAlreadyFinishedWork(ctx, workInProgress, renderLanes);
  }

  const currentChild = !current ? null : current.child;

  workInProgress.child = reconcileChildFibers(
    ctx,
    workInProgress,
    currentChild,
    state.element,
    renderLanes,
  );

  return workInProgress.child;
}

function updateFunctionComponent(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
  renderLanes: Lanes,
): Fiber | null {
  const Component = workInProgress.type as FunctionComponentType;
  const props = workInProgress.pendingProps as Props;
  const children = renderWithHooks(ctx, current, workInProgress, Component, props);

  if (current && !ctx.didReceiveUpdate) {
    workInProgress.updateQueue = current.updateQueue;
    workInProgress.flags &= ~(Passive | Update);
    current.lanes &= ~renderLanes;

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "bailoutHooks",
      fiber: workInProgress,
      tone: "bailout",
      title: `${fiberName(workInProgress)} rendered, but nothing changed: discard the output`,
      detail:
        "The component **was called** (an update was pending), but every state ended up equal and props are the same. React restores the previous effect list, clears the effect flags, and does not reconcile the returned elements.",
    });

    return bailoutOnAlreadyFinishedWork(ctx, workInProgress, renderLanes);
  }

  workInProgress.child = reconcileChildFibers(
    ctx,
    workInProgress,
    !current ? null : current.child,
    children,
    renderLanes,
  );

  return workInProgress.child;
}

function updateHostComponent(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
  renderLanes: Lanes,
): Fiber | null {
  const props = workInProgress.pendingProps as Props;

  if (shouldSetTextContent(props)) {
    ctx.emit({
      pkg: "react-dom",
      phase: "render",
      subphase: "beginWork",
      fn: "shouldSetTextContent",
      fiber: workInProgress,
      title: `<${fiberName(workInProgress)}> has a single text child: no text fiber`,
      detail: `react-dom's host config says a lone string/number child is written directly as \`textContent\`, so the reconciler creates **no** HostText fiber for it.`,
    });

    const staleChildren = !current ? null : current.child;

    workInProgress.child = !staleChildren
      ? null
      : reconcileChildFibers(ctx, workInProgress, staleChildren, null, renderLanes);

    return null;
  }

  workInProgress.child = reconcileChildFibers(
    ctx,
    workInProgress,
    !current ? null : current.child,
    props.children,
    renderLanes,
  );

  return workInProgress.child;
}
