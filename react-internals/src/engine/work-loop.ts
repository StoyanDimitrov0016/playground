import { beginWork } from "./begin-work";
import { commitRoot, flushPassiveEffects } from "./commit";
import { completeWork } from "./complete-work";
import {
  getHighestPriorityLane,
  IdleLane,
  IdlePriority,
  includesSomeLane,
  InputContinuousLane,
  laneName,
  NormalPriority,
  SyncLane,
  UserBlockingPriority,
  type Lane,
  type Lanes,
} from "./constants";
import { queueMicrotask, type EngineContext, type Work } from "./context";
import { createWorkInProgress } from "./fiber";
import { cancelCallback, scheduleCallback } from "./scheduler";
import { fiberName } from "./snapshot";
import type { Fiber, FiberRoot } from "./types";
import { finishQueueingConcurrentUpdates } from "./update-queue";

/** ReactFiberWorkLoop.js `scheduleUpdateOnFiber`. */
export function scheduleUpdateOnFiber(
  ctx: EngineContext,
  root: FiberRoot,
  fiber: Fiber,
  lane: Lane,
): void {
  root.pendingLanes |= lane;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "schedule",
    fn: "scheduleUpdateOnFiber",
    fiber,
    title: `markRootUpdated: root.pendingLanes = ${laneName(root.pendingLanes)}`,
    detail:
      "The root now knows that some lane has work. It does not know which fibers yet. That is resolved through `fiber.lanes` and `childLanes` during render.",
  });

  ensureRootIsScheduled(ctx, root);
}

/** ReactFiberRootScheduler.js `ensureRootIsScheduled`. */
export function ensureRootIsScheduled(ctx: EngineContext, root: FiberRoot): void {
  if (ctx.didScheduleMicrotask) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "schedule",
      fn: "ensureRootIsScheduled",
      tone: "batch",
      title: "Already scheduled: this update joins the same batch",
      detail:
        "A microtask to process the root schedule is already queued. No new work is created. **This is automatic batching**: every update before that microtask runs is rendered in one pass.",
    });

    return;
  }

  ctx.didScheduleMicrotask = true;

  queueMicrotask(ctx, "processRootScheduleInMicrotask", "react-reconciler", () =>
    processRootScheduleInMicrotask(ctx, root),
  );

  ctx.emit({
    pkg: "react-reconciler",
    phase: "schedule",
    fn: "ensureRootIsScheduled",
    tone: "batch",
    title: "queueMicrotask(processRootScheduleInMicrotask)",
    detail:
      "React does not render now. It queues a **microtask**, which runs after the current event handler (and any other synchronous code) has finished. More `setState` calls until then are batched.",
  });
}

function getNextLanes(root: FiberRoot): Lanes {
  return getHighestPriorityLane(root.pendingLanes);
}

function lanesToSchedulerPriority(lane: Lane): number {
  if (lane === SyncLane || lane === InputContinuousLane) {
    return UserBlockingPriority;
  }

  if (lane === IdleLane) {
    return IdlePriority;
  }

  return NormalPriority;
}

function* processRootScheduleInMicrotask(ctx: EngineContext, root: FiberRoot): Work {
  ctx.didScheduleMicrotask = false;

  const nextLanes = getNextLanes(root);

  ctx.emit({
    pkg: "react-reconciler",
    phase: "schedule",
    fn: "processRootScheduleInMicrotask",
    title: `getNextLanes(root) → ${laneName(nextLanes)}`,
    detail: `Pending: ${laneName(root.pendingLanes)}. React picks the **highest priority** (lowest bit) lanes to work on next.`,
  });

  yield;

  if (!nextLanes) {
    return;
  }

  if (includesSomeLane(nextLanes, SyncLane)) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "schedule",
      fn: "flushSyncWorkAcrossRoots",
      title: "SyncLane: render right now, inside this microtask",
      detail:
        "Sync work skips Scheduler entirely. It is flushed at the end of the microtask, so a click's re-render happens **before** the browser gets a chance to paint.",
    });

    yield;
    yield* performWorkOnRoot(ctx, root, nextLanes);

    return;
  }

  if (root.callbackNode && root.callbackPriority === nextLanes) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "schedule",
      fn: "scheduleTaskForRootDuringMicrotask",
      tone: "batch",
      title: "Same priority task already exists: reuse it",
    });

    return;
  }

  if (root.callbackNode) {
    cancelCallback(root.callbackNode);
  }

  root.callbackPriority = nextLanes;
  root.callbackNode = scheduleCallback(
    ctx,
    lanesToSchedulerPriority(nextLanes),
    "performWorkOnRootViaSchedulerTask",
    () => performWorkOnRootViaSchedulerTask(ctx, root),
  );
}

function* performWorkOnRootViaSchedulerTask(ctx: EngineContext, root: FiberRoot): Work {
  root.callbackNode = null;
  root.callbackPriority = 0;

  const lanes = getNextLanes(root);

  if (!lanes) {
    return;
  }

  yield* performWorkOnRoot(ctx, root, lanes);
}

/** ReactFiberWorkLoop.js `performWorkOnRoot`: render, then commit. */
function* performWorkOnRoot(ctx: EngineContext, root: FiberRoot, lanes: Lanes): Work {
  if (ctx.rootWithPendingPassiveEffects) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "passive",
      fn: "flushPassiveEffects",
      title: "Flush leftover passive effects before rendering again",
      detail:
        "A new render must never start while effects from the previous commit are still pending. They are flushed first.",
    });

    yield* flushPassiveEffects(ctx);
  }

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    fn: "performWorkOnRoot",
    title: `performWorkOnRoot(${laneName(lanes)}) → renderRootSync`,
    detail: `${laneName(lanes)} is a **blocking** lane, so the render uses \`workLoopSync\` and runs to completion. Only transition and retry lanes use \`workLoopConcurrent\`, which checks \`shouldYield()\` between fibers. This simulation still pauses after every fiber so you can watch.`,
  });

  yield;

  ctx.executionContext = "render";

  yield* renderRootSync(ctx, root, lanes);

  ctx.executionContext = "commit";

  const finishedWork = root.current.alternate;

  if (!finishedWork) {
    throw new Error("Render finished without a work-in-progress root.");
  }

  ctx.finishedWork = finishedWork;

  yield* commitRoot(ctx, root, finishedWork, lanes);

  ctx.executionContext = "none";

  if (root.pendingLanes) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "schedule",
      fn: "ensureRootIsScheduled",
      title: `Lanes left over: ${laneName(root.pendingLanes)}, schedule another render`,
    });

    ensureRootIsScheduled(ctx, root);
  }
}

function* renderRootSync(ctx: EngineContext, root: FiberRoot, lanes: Lanes): Work {
  prepareFreshStack(ctx, root, lanes);

  yield;

  while (ctx.workInProgress) {
    yield* performUnitOfWork(ctx, ctx.workInProgress);
  }

  ctx.workInProgressRoot = null;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    fn: "renderRootSync",
    title: "Render phase complete: the work-in-progress tree is ready",
    detail:
      "Nothing visible has happened yet. All results sit on the work-in-progress fibers: new state in hooks, new DOM nodes not attached yet, and flags saying what to change. Commit applies them all at once.",
  });

  yield;
}

/** ReactFiberWorkLoop.js `prepareFreshStack`. */
function prepareFreshStack(ctx: EngineContext, root: FiberRoot, lanes: Lanes): void {
  const { fiber, reused } = createWorkInProgress(ctx, root.current, null);

  ctx.workInProgressRoot = root;
  ctx.workInProgress = fiber;
  ctx.renderLanes = lanes;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    fn: "prepareFreshStack",
    fiber,
    title: `createWorkInProgress(HostRoot): ${reused ? `reuse alternate #${fiber.id}` : `allocate #${fiber.id}`}`,
    detail: `${reused ? "**Double buffering:** the alternate from the previous render is recycled instead of allocating a new object. " : "First render: the HostRoot gets its alternate. "}\`renderLanes = ${laneName(lanes)}\`. From here on, the work loop builds the work-in-progress tree, one fiber at a time.`,
  });

  finishQueueingConcurrentUpdates(ctx);
}

/** ReactFiberWorkLoop.js `performUnitOfWork`. */
function* performUnitOfWork(ctx: EngineContext, unitOfWork: Fiber): Work {
  const current = unitOfWork.alternate;
  const next = beginWork(ctx, current, unitOfWork, ctx.renderLanes);

  unitOfWork.memoizedProps = unitOfWork.pendingProps;

  yield;

  if (!next) {
    yield* completeUnitOfWork(ctx, unitOfWork);

    return;
  }

  ctx.workInProgress = next;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "performUnitOfWork",
    fiber: next,
    title: `Go down: workInProgress = ${fiberName(next)}`,
  });

  yield;
}

/** ReactFiberWorkLoop.js `completeUnitOfWork`: walk up until a sibling is found. */
function* completeUnitOfWork(ctx: EngineContext, unitOfWork: Fiber): Work {
  let completed: Fiber | null = unitOfWork;

  while (completed) {
    ctx.workInProgress = completed;
    completeWork(ctx, completed.alternate, completed);

    yield;

    const sibling: Fiber | null = completed.sibling;

    if (sibling) {
      ctx.workInProgress = sibling;

      ctx.emit({
        pkg: "react-reconciler",
        phase: "render",
        subphase: "beginWork",
        fn: "completeUnitOfWork",
        fiber: sibling,
        title: `Go to sibling: workInProgress = ${fiberName(sibling)}`,
      });

      yield;

      return;
    }

    completed = completed.return;
    ctx.workInProgress = completed;
  }
}
