import { NoLanes, type Lane, type Lanes } from "./constants";
import type { Fiber, FiberRoot, Hook, HookQueue, HookUpdate, PackageName, Phase } from "./types";
import type { Snapshot } from "./snapshot";

export type Work = Generator<void, void, void>;

export interface LoopTask {
  id: number;
  label: string;
  queuedBy: PackageName;
  run: () => Work;
}

export type DispatcherName =
  | "ContextOnlyDispatcher"
  | "HooksDispatcherOnMount"
  | "HooksDispatcherOnUpdate"
  | "HooksDispatcherOnRerender";

export type ExecutionContext = "none" | "event" | "render" | "commit" | "passive";

export type StepTone =
  | "default"
  | "dom"
  | "effect"
  | "bailout"
  | "error"
  | "batch"
  | "swap"
  | "paint"
  | "user";

export interface StepInput {
  pkg: PackageName;
  phase: Phase;
  fn: string;
  title: string;
  detail?: string;
  subphase?: string;
  fiber?: Fiber | null;
  hookIndex?: number;
  tone?: StepTone;
}

export interface Step {
  index: number;
  pkg: PackageName;
  phase: Phase;
  subphase: string | null;
  fn: string;
  title: string;
  detail: string | null;
  fiberId: number | null;
  hookIndex: number | null;
  tone: StepTone;
  snapshot: Snapshot;
}

export interface PendingConcurrentUpdate {
  fiber: Fiber;
  queue: HookQueue;
  update: HookUpdate;
  lane: Lane;
}

/**
 * Everything React keeps in module-level variables lives here instead,
 * so several independent engines can exist on one page.
 */
export interface EngineContext {
  steps: Step[];
  emit: (input: StepInput) => void;
  userLog: (message: string) => void;

  macrotasks: LoopTask[];
  microtasks: LoopTask[];
  running: { task: LoopTask; work: Work } | null;
  domDirty: boolean;
  nextTaskId: number;

  root: FiberRoot | null;
  executionContext: ExecutionContext;
  currentUpdatePriority: Lane;
  currentEventLabel: string | null;

  workInProgressRoot: FiberRoot | null;
  workInProgress: Fiber | null;
  finishedWork: Fiber | null;
  renderLanes: Lanes;
  concurrentQueues: PendingConcurrentUpdate[];

  didScheduleMicrotask: boolean;
  rootWithPendingPassiveEffects: FiberRoot | null;
  pendingPassiveEffectsLanes: Lanes;
  pendingPassiveFinishedWork: Fiber | null;
  pendingPassiveDeletions: Fiber[];

  dispatcher: DispatcherName;
  currentlyRenderingFiber: Fiber | null;
  currentHook: Hook | null;
  workInProgressHook: Hook | null;
  hookIndex: number;
  didReceiveUpdate: boolean;
  /** Set when a component calls its own setState while rendering: it must run again. */
  didScheduleRenderPhaseUpdate: boolean;

  nextFiberId: number;
  nextUpdateId: number;
}

export function createContext(): EngineContext {
  return {
    steps: [],
    emit: () => {},
    userLog: () => {},

    macrotasks: [],
    microtasks: [],
    running: null,
    domDirty: false,
    nextTaskId: 1,

    root: null,
    executionContext: "none",
    currentUpdatePriority: NoLanes,
    currentEventLabel: null,

    workInProgressRoot: null,
    workInProgress: null,
    finishedWork: null,
    renderLanes: NoLanes,
    concurrentQueues: [],

    didScheduleMicrotask: false,
    rootWithPendingPassiveEffects: null,
    pendingPassiveEffectsLanes: NoLanes,
    pendingPassiveFinishedWork: null,
    pendingPassiveDeletions: [],

    dispatcher: "ContextOnlyDispatcher",
    currentlyRenderingFiber: null,
    currentHook: null,
    workInProgressHook: null,
    didScheduleRenderPhaseUpdate: false,
    hookIndex: 0,
    didReceiveUpdate: false,

    nextFiberId: 1,
    nextUpdateId: 1,
  };
}

export function queueMacrotask(
  ctx: EngineContext,
  label: string,
  queuedBy: PackageName,
  run: () => Work,
): LoopTask {
  const task: LoopTask = { id: ctx.nextTaskId, label, queuedBy, run };

  ctx.nextTaskId += 1;
  ctx.macrotasks.push(task);

  return task;
}

export function queueMicrotask(
  ctx: EngineContext,
  label: string,
  queuedBy: PackageName,
  run: () => Work,
): LoopTask {
  const task: LoopTask = { id: ctx.nextTaskId, label, queuedBy, run };

  ctx.nextTaskId += 1;
  ctx.microtasks.push(task);

  return task;
}
