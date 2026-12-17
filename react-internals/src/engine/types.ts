import type { Lane, Lanes, WorkTag } from "./constants";

export type PackageName = "react" | "scheduler" | "react-reconciler" | "react-dom" | "browser";

export type Phase = "trigger" | "schedule" | "render" | "commit" | "paint" | "passive" | "idle";

export type Props = Record<string, unknown> & { children?: unknown };

export type FunctionComponentType = ((props: Props) => unknown) & { displayName?: string };

export type ElementType = string | FunctionComponentType;

/** What `jsx()` / `createElement()` return: a plain, immutable description. */
export interface ReactElement {
  $$typeof: symbol;
  type: ElementType;
  key: string | null;
  props: Props;
}

/** Host node created by the react-dom host config. */
export type HostInstance = HTMLElement;
export type TextInstance = Text;

export type Action = unknown;
export type Reducer = (state: unknown, action: Action) => unknown;

/** A single queued state update (ReactFiberHooks.js `Update`). */
export interface HookUpdate {
  id: number;
  lane: Lane;
  action: Action;
  hasEagerState: boolean;
  eagerState: unknown;
  next: HookUpdate | null;
}

/** Hook update queue (`UpdateQueue` in ReactFiberHooks.js). `pending` is a circular list. */
export interface HookQueue {
  pending: HookUpdate | null;
  lanes: Lanes;
  dispatch: ((action: Action) => void) | null;
  lastRenderedReducer: Reducer;
  lastRenderedState: unknown;
}

export type HookKind =
  | "useState"
  | "useReducer"
  | "useEffect"
  | "useLayoutEffect"
  | "useRef"
  | "useMemo"
  | "useCallback";

/**
 * One node of the hooks linked list stored at `fiber.memoizedState`.
 * `debugKind` does not exist in React: it is only here so the UI can label hooks.
 */
export interface Hook {
  memoizedState: unknown;
  baseState: unknown;
  baseQueue: HookUpdate | null;
  queue: HookQueue | null;
  next: Hook | null;
  debugKind: HookKind;
}

export type EffectDestroy = () => void;
export type EffectCreate = () => unknown;

/** `Effect` in ReactFiberHooks.js; stored as a circular list on `fiber.updateQueue.lastEffect`. */
export interface Effect {
  tag: number;
  create: EffectCreate;
  inst: { destroy: EffectDestroy | null };
  deps: unknown[] | null;
  next: Effect | null;
  debugHookIndex: number;
}

export interface FunctionComponentUpdateQueue {
  lastEffect: Effect | null;
}

export interface RootState {
  element: unknown;
}

export interface RootUpdate {
  lane: Lane;
  element: unknown;
}

export interface HostRootUpdateQueue {
  pending: RootUpdate[];
}

export interface Fiber {
  /** Debug id, unique per fiber object (the two alternates have different ids). */
  id: number;
  tag: WorkTag;
  key: string | null;
  type: ElementType | null;
  stateNode: HostInstance | TextInstance | FiberRoot | null;

  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
  index: number;

  pendingProps: unknown;
  memoizedProps: unknown;
  memoizedState: unknown;
  updateQueue: FunctionComponentUpdateQueue | HostRootUpdateQueue | null;

  flags: number;
  subtreeFlags: number;
  deletions: Fiber[] | null;

  lanes: Lanes;
  childLanes: Lanes;

  alternate: Fiber | null;
}

export interface FiberRoot {
  containerInfo: HTMLElement;
  current: Fiber;
  pendingLanes: Lanes;
  callbackNode: SchedulerTask | null;
  callbackPriority: Lane;
}

export interface SchedulerTask {
  id: number;
  priority: number;
  label: string;
  cancelled: boolean;
}
