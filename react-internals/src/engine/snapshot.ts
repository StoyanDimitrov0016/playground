import {
  HookHasEffect,
  HookLayout,
  HostRoot,
  HostText,
  WORK_TAG_NAMES,
  type Lanes,
} from "./constants";
import type { DispatcherName, EngineContext, ExecutionContext, LoopTask } from "./context";
import { describe, elementTypeName } from "./describe";
import type {
  Effect,
  Fiber,
  FunctionComponentUpdateQueue,
  Hook,
  HookKind,
  HookUpdate,
  HostRootUpdateQueue,
  RootState,
} from "./types";

export interface UpdateSnapshot {
  id: number;
  lane: number;
  action: string;
  eagerState: string | null;
}

export interface HookSnapshot {
  index: number;
  kind: HookKind;
  memoizedState: string;
  baseState: string;
  hasQueue: boolean;
  pending: UpdateSnapshot[];
  baseQueue: UpdateSnapshot[];
}

export interface EffectSnapshot {
  hookIndex: number;
  kind: "layout" | "passive";
  hasEffect: boolean;
  deps: string | null;
  hasDestroy: boolean;
}

export interface FiberSnapshot {
  id: number;
  tag: number;
  tagName: string;
  name: string;
  key: string | null;
  index: number;
  returnId: number | null;
  childId: number | null;
  siblingId: number | null;
  alternateId: number | null;
  flags: number;
  subtreeFlags: number;
  lanes: number;
  childLanes: number;
  pendingProps: string;
  memoizedProps: string | null;
  propsChanged: boolean;
  hooks: HookSnapshot[];
  effects: EffectSnapshot[];
  rootState: string | null;
  rootPending: string[];
  stateNode: string | null;
  deletionIds: number[];
}

export interface TaskSnapshot {
  id: number;
  label: string;
}

export interface Snapshot {
  fibers: Record<number, FiberSnapshot>;
  currentRootId: number | null;
  alternateRootId: number | null;
  workInProgressId: number | null;
  renderInProgress: boolean;
  finishedWorkId: number | null;
  dispatcher: DispatcherName;
  executionContext: ExecutionContext;
  currentUpdatePriority: Lanes;
  rootPendingLanes: Lanes;
  renderLanes: Lanes;
  concurrentQueue: Array<{ fiberId: number; updateId: number; lane: number; action: string }>;
  eventLoop: {
    running: TaskSnapshot | null;
    microtasks: TaskSnapshot[];
    macrotasks: TaskSnapshot[];
  };
}

export function fiberName(fiber: Fiber): string {
  if (fiber.tag === HostRoot) {
    return "HostRoot";
  }

  if (fiber.tag === HostText) {
    return "#text";
  }

  return elementTypeName(fiber.type);
}

export function captureSnapshot(ctx: EngineContext): Snapshot {
  const fibers: Record<number, FiberSnapshot> = {};
  const root = ctx.root;

  if (root) {
    collect(root.current, fibers);
  }

  const alternate = !root ? null : root.current.alternate;
  const running = !ctx.running ? null : toTask(ctx.running.task);

  return {
    fibers,
    currentRootId: !root ? null : root.current.id,
    alternateRootId: !alternate ? null : alternate.id,
    workInProgressId: !ctx.workInProgress ? null : ctx.workInProgress.id,
    renderInProgress: ctx.workInProgressRoot !== null,
    finishedWorkId: !ctx.finishedWork ? null : ctx.finishedWork.id,
    dispatcher: ctx.dispatcher,
    executionContext: ctx.executionContext,
    currentUpdatePriority: ctx.currentUpdatePriority,
    rootPendingLanes: !root ? 0 : root.pendingLanes,
    renderLanes: ctx.renderLanes,
    concurrentQueue: ctx.concurrentQueues.map((entry) => ({
      fiberId: entry.fiber.id,
      updateId: entry.update.id,
      lane: entry.lane,
      action: describe(entry.update.action),
    })),
    eventLoop: {
      running,
      microtasks: ctx.microtasks.map(toTask),
      macrotasks: ctx.macrotasks.map(toTask),
    },
  };
}

function toTask(task: LoopTask): TaskSnapshot {
  return { id: task.id, label: task.label };
}

function collect(start: Fiber, out: Record<number, FiberSnapshot>): void {
  const stack: Fiber[] = [start];

  while (stack.length > 0) {
    const fiber = stack.pop();

    if (!fiber || out[fiber.id]) {
      continue;
    }

    out[fiber.id] = snapshotFiber(fiber);

    for (const next of [fiber.child, fiber.sibling, fiber.alternate, fiber.return]) {
      if (next) {
        stack.push(next);
      }
    }

    for (const deleted of fiber.deletions ?? []) {
      stack.push(deleted);
    }
  }
}

function snapshotFiber(fiber: Fiber): FiberSnapshot {
  const isRoot = fiber.tag === HostRoot;
  const hooks = isRoot ? [] : snapshotHooks(fiber.memoizedState as Hook | null);
  const effects = isRoot ? [] : snapshotEffects(fiber.updateQueue as FunctionComponentUpdateQueue);
  const rootState = isRoot ? describe((fiber.memoizedState as RootState | null)?.element) : null;
  const rootQueue = isRoot ? (fiber.updateQueue as HostRootUpdateQueue | null) : null;

  return {
    id: fiber.id,
    tag: fiber.tag,
    tagName: WORK_TAG_NAMES[fiber.tag] ?? String(fiber.tag),
    name: fiberName(fiber),
    key: fiber.key,
    index: fiber.index,
    returnId: fiber.return?.id ?? null,
    childId: fiber.child?.id ?? null,
    siblingId: fiber.sibling?.id ?? null,
    alternateId: fiber.alternate?.id ?? null,
    flags: fiber.flags,
    subtreeFlags: fiber.subtreeFlags,
    lanes: fiber.lanes,
    childLanes: fiber.childLanes,
    pendingProps: describe(fiber.pendingProps),
    memoizedProps: fiber.memoizedProps === null ? null : describe(fiber.memoizedProps),
    propsChanged: fiber.memoizedProps !== fiber.pendingProps,
    hooks,
    effects,
    rootState,
    rootPending: (rootQueue?.pending ?? []).map((update) => describe(update.element)),
    stateNode: describeStateNode(fiber),
    deletionIds: (fiber.deletions ?? []).map((deleted) => deleted.id),
  };
}

function describeStateNode(fiber: Fiber): string | null {
  if (!fiber.stateNode) {
    return null;
  }

  if (fiber.tag === HostRoot) {
    return "FiberRoot";
  }

  return describe(fiber.stateNode);
}

function snapshotHooks(first: Hook | null): HookSnapshot[] {
  const hooks: HookSnapshot[] = [];
  let hook = first;
  let index = 0;

  while (hook) {
    hooks.push({
      index,
      kind: hook.debugKind,
      memoizedState: describeHookState(hook),
      baseState: describe(hook.baseState),
      hasQueue: hook.queue !== null,
      pending: circularToArray(hook.queue?.pending ?? null),
      baseQueue: circularToArray(hook.baseQueue),
    });

    hook = hook.next;
    index += 1;
  }

  return hooks;
}

function describeHookState(hook: Hook): string {
  if (hook.debugKind === "useEffect" || hook.debugKind === "useLayoutEffect") {
    const effect = hook.memoizedState as Effect | null;

    return !effect ? "null" : `Effect { deps: ${describe(effect.deps)} }`;
  }

  return describe(hook.memoizedState);
}

/** Pending queues are circular: `pending` points at the LAST update, `pending.next` is the first. */
export function circularToArray(last: HookUpdate | null): UpdateSnapshot[] {
  if (!last) {
    return [];
  }

  const result: UpdateSnapshot[] = [];
  let update = last.next;

  while (update) {
    result.push({
      id: update.id,
      lane: update.lane,
      action: describe(update.action),
      eagerState: update.hasEagerState ? describe(update.eagerState) : null,
    });

    if (update === last) {
      break;
    }

    update = update.next;
  }

  return result;
}

function snapshotEffects(queue: FunctionComponentUpdateQueue | null): EffectSnapshot[] {
  const lastEffect = queue?.lastEffect ?? null;

  if (!lastEffect) {
    return [];
  }

  const result: EffectSnapshot[] = [];
  let effect = lastEffect.next;

  while (effect) {
    result.push({
      hookIndex: effect.debugHookIndex,
      kind: (effect.tag & HookLayout) !== 0 ? "layout" : "passive",
      hasEffect: (effect.tag & HookHasEffect) !== 0,
      deps: effect.deps === null ? null : describe(effect.deps),
      hasDestroy: effect.inst.destroy !== null,
    });

    if (effect === lastEffect) {
      break;
    }

    effect = effect.next;
  }

  return result;
}
