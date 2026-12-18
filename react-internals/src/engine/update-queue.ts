import { DefaultLane, HostRoot, laneName, NoLane, type Lane } from "./constants";
import type { EngineContext } from "./context";
import { describe } from "./describe";
import { fiberName } from "./snapshot";
import type { Action, Fiber, FiberRoot, HookQueue, HookUpdate } from "./types";
import { scheduleUpdateOnFiber } from "./work-loop";

/**
 * ReactFiberWorkLoop.js `requestUpdateLane`.
 * The lane comes from the host (react-dom): inside a discrete event like `click` it is
 * SyncLane. With no event (timers, effects, fetch callbacks) it is DefaultLane.
 */
export function requestUpdateLane(ctx: EngineContext, fiber: Fiber): Lane {
  const lane = !ctx.currentUpdatePriority ? DefaultLane : ctx.currentUpdatePriority;
  const reason = !ctx.currentUpdatePriority
    ? "No event is being dispatched right now, so `resolveUpdatePriority()` in react-dom falls back to **DefaultEventPriority**."
    : `We are inside the discrete \`${ctx.currentEventLabel ?? "event"}\` handler: react-dom set the update priority to **DiscreteEventPriority**.`;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "trigger",
    fn: "requestUpdateLane",
    fiber,
    title: `Pick a lane: ${laneName(lane)}`,
    detail: `${reason}\n\nA lane is one bit in a 31-bit mask. Lower bits are more urgent. Several updates in one lane are rendered together, and that is the core of batching.`,
  });

  return lane;
}

/**
 * ReactFiberHooks.js `enqueueRenderPhaseUpdate`: a component set its own state while rendering.
 * No lane and no schedule: the update goes straight into the queue, and `renderWithHooks`
 * calls the component again before leaving it.
 */
function enqueueRenderPhaseUpdate(
  ctx: EngineContext,
  fiber: Fiber,
  queue: HookQueue,
  action: Action,
): void {
  const rendering = ctx.currentlyRenderingFiber;

  if (!rendering || (fiber !== rendering && fiber.alternate !== rendering)) {
    throw new Error(
      "Cannot update a component while rendering a different component. This simulation only models a component updating its own state during render.",
    );
  }

  const update: HookUpdate = {
    id: ctx.nextUpdateId,
    lane: NoLane,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null,
  };

  ctx.nextUpdateId += 1;

  const pending = queue.pending;

  if (!pending) {
    update.next = update;
  } else {
    update.next = pending.next;
    pending.next = update;
  }

  queue.pending = update;
  ctx.didScheduleRenderPhaseUpdate = true;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "enqueueRenderPhaseUpdate",
    fiber: rendering,
    tone: "user",
    title: `setState(${describe(action)}) while ${fiberName(rendering)} is rendering`,
    detail: `${fiberName(rendering)} updated its own state during render. Nothing is scheduled: the update goes straight into the hook's circular \`queue.pending\`, and React marks that the component must run again as soon as it returns.`,
  });
}

/** ReactFiberHooks.js `dispatchSetState`: what `setCount(...)` really is. */
export function dispatchSetState(
  ctx: EngineContext,
  fiber: Fiber,
  queue: HookQueue,
  action: Action,
): void {
  if (ctx.executionContext === "render") {
    enqueueRenderPhaseUpdate(ctx, fiber, queue, action);

    return;
  }

  ctx.emit({
    pkg: "react-reconciler",
    phase: "trigger",
    fn: "dispatchSetState",
    fiber,
    tone: "user",
    title: `setState(${describe(action)}) on ${fiberName(fiber)}`,
    detail: `The setter was bound to this fiber and this hook's queue when the hook mounted. Nothing renders yet: the call only **records** an update.`,
  });

  const lane = requestUpdateLane(ctx, fiber);
  const update: HookUpdate = {
    id: ctx.nextUpdateId,
    lane,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null,
  };

  ctx.nextUpdateId += 1;

  const alternate = fiber.alternate;
  const fiberIsIdle = !fiber.lanes && (!alternate || !alternate.lanes);

  if (fiberIsIdle) {
    const currentState = queue.lastRenderedState;
    const eagerState = queue.lastRenderedReducer(currentState, action);

    update.hasEagerState = true;
    update.eagerState = eagerState;

    if (Object.is(eagerState, currentState)) {
      ctx.concurrentQueues.push({ fiber, queue, update, lane: NoLane });

      ctx.emit({
        pkg: "react-reconciler",
        phase: "trigger",
        fn: "enqueueConcurrentHookUpdateAndEagerlyBailout",
        fiber,
        tone: "bailout",
        title: `Eager bailout: ${describe(eagerState)} is the same state, no render scheduled`,
        detail: `The fiber had no other pending work, so React ran the reducer **right away** to compare. \`Object.is(${describe(eagerState)}, ${describe(currentState)})\` is true, so nothing is scheduled. The update is still kept (it might be rebased later), but no lane is marked.`,
      });

      return;
    }

    ctx.emit({
      pkg: "react-reconciler",
      phase: "trigger",
      fn: "dispatchSetState",
      fiber,
      title: `Eager state computed: ${describe(eagerState)}`,
      detail: `The fiber was idle, so React computed the next state now to check whether it changed. It did, so the update must be scheduled. The result is cached on the update (\`hasEagerState\`) so render can reuse it.`,
    });
  }

  const root = enqueueConcurrentHookUpdate(ctx, fiber, queue, update, lane);

  scheduleUpdateOnFiber(ctx, root, fiber, lane);
}

/**
 * ReactFiberConcurrentUpdates.js: updates are NOT linked into the hook queue immediately.
 * They are parked in a global array until the next render starts.
 */
function enqueueConcurrentHookUpdate(
  ctx: EngineContext,
  fiber: Fiber,
  queue: HookQueue,
  update: HookUpdate,
  lane: Lane,
): FiberRoot {
  ctx.concurrentQueues.push({ fiber, queue, update, lane });

  fiber.lanes |= lane;

  if (fiber.alternate) {
    fiber.alternate.lanes |= lane;
  }

  ctx.emit({
    pkg: "react-reconciler",
    phase: "trigger",
    fn: "enqueueConcurrentHookUpdate",
    fiber,
    tone: "batch",
    title: `Park update #${update.id} in concurrentQueues (${ctx.concurrentQueues.length} waiting)`,
    detail: `The update sits in a global array until rendering starts. \`fiber.lanes |= ${laneName(lane)}\` (on both alternates) marks this fiber as having pending work.`,
  });

  return getRootForUpdatedFiber(fiber);
}

export function getRootForUpdatedFiber(fiber: Fiber): FiberRoot {
  let node = fiber;

  while (node.return) {
    node = node.return;
  }

  if (node.tag !== HostRoot) {
    throw new Error("Update on an unmounted fiber.");
  }

  return node.stateNode as FiberRoot;
}

/**
 * Called from `prepareFreshStack`: moves every parked update into its hook queue
 * (a circular linked list) and marks `childLanes` on every ancestor.
 */
export function finishQueueingConcurrentUpdates(ctx: EngineContext): void {
  const parked = ctx.concurrentQueues;

  ctx.concurrentQueues = [];

  if (parked.length === 0) {
    return;
  }

  for (const { fiber, queue, update, lane } of parked) {
    const pending = queue.pending;

    if (!pending) {
      update.next = update;
    } else {
      update.next = pending.next;
      pending.next = update;
    }

    queue.pending = update;

    if (lane) {
      markUpdateLaneFromFiberToRoot(fiber, lane);
    }
  }

  const fibers = new Set(parked.map((entry) => fiberName(entry.fiber)));

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    fn: "finishQueueingConcurrentUpdates",
    tone: "batch",
    title: `Move ${parked.length} parked update(s) into hook queues`,
    detail: `Each update is linked into \`hook.queue.pending\`, a **circular** list where \`pending\` is the last update and \`pending.next\` the first. Ancestors of ${[...fibers].join(", ")} get the lane in \`childLanes\`, so the work loop knows which subtrees to visit.`,
  });
}

function markUpdateLaneFromFiberToRoot(source: Fiber, lane: Lane): void {
  let parent = source.return;

  while (parent) {
    parent.childLanes |= lane;

    if (parent.alternate) {
      parent.alternate.childLanes |= lane;
    }

    parent = parent.return;
  }
}
