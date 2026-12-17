import {
  describe,
  type EffectSnapshot,
  type FiberSnapshot,
  type HookSnapshot,
  type UpdateSnapshot,
} from "~/engine";

/** The subset of a real React 19 fiber we read. Everything here is private React API. */
interface RealFiber {
  tag: number;
  key: string | null;
  type: unknown;
  stateNode: unknown;
  return: RealFiber | null;
  child: RealFiber | null;
  sibling: RealFiber | null;
  alternate: RealFiber | null;
  index: number;
  pendingProps: unknown;
  memoizedProps: unknown;
  memoizedState: unknown;
  updateQueue: unknown;
  flags: number;
  subtreeFlags: number;
  lanes: number;
  childLanes: number;
  deletions: RealFiber[] | null;
}

interface RealHook {
  memoizedState: unknown;
  baseState: unknown;
  baseQueue: RealUpdate | null;
  queue: {
    pending: RealUpdate | null;
    dispatch?: unknown;
    lastRenderedReducer?: { name?: string };
  } | null;
  next: RealHook | null;
}

interface RealUpdate {
  lane: number;
  action: unknown;
  hasEagerState?: boolean;
  eagerState?: unknown;
  next: RealUpdate | null;
}

interface RealEffect {
  tag: number;
  create: unknown;
  deps: unknown[] | null;
  inst?: { destroy?: unknown };
  next: RealEffect | null;
}

export interface RealTree {
  fibers: Record<number, FiberSnapshot>;
  currentRootId: number | null;
  alternateRootId: number | null;
}

const TAG_NAMES: Record<number, string> = {
  0: "FunctionComponent",
  1: "ClassComponent",
  3: "HostRoot",
  5: "HostComponent",
  6: "HostText",
  7: "Fragment",
  11: "ForwardRef",
  14: "MemoComponent",
  15: "SimpleMemoComponent",
  26: "HostHoistable",
  27: "HostSingleton",
};

const ids = new WeakMap<object, number>();
let nextId = 1;

function idOf(fiber: RealFiber): number {
  let id = ids.get(fiber);

  if (!id) {
    id = nextId;
    nextId += 1;
    ids.set(fiber, id);
  }

  return id;
}

/** createRoot marks the container with `__reactContainer$<random>` = the first HostRoot fiber. */
export function findHostRoot(container: HTMLElement): RealFiber | null {
  const key = Object.keys(container).find((name) => name.startsWith("__reactContainer$"));

  if (!key) {
    return null;
  }

  return (container as unknown as Record<string, RealFiber>)[key] ?? null;
}

export function readRealTree(container: HTMLElement): RealTree {
  const marked = findHostRoot(container);
  const fiberRoot = (marked?.stateNode ?? null) as { current: RealFiber } | null;
  const current = fiberRoot?.current ?? null;
  const fibers: Record<number, FiberSnapshot> = {};

  if (!current) {
    return { fibers, currentRootId: null, alternateRootId: null };
  }

  collect(current, fibers);

  if (current.alternate) {
    collect(current.alternate, fibers);
  }

  return {
    fibers,
    currentRootId: idOf(current),
    alternateRootId: !current.alternate ? null : idOf(current.alternate),
  };
}

function collect(start: RealFiber, out: Record<number, FiberSnapshot>): void {
  const stack: RealFiber[] = [start];

  while (stack.length > 0) {
    const fiber = stack.pop();

    if (!fiber || out[idOf(fiber)]) {
      continue;
    }

    out[idOf(fiber)] = toSnapshot(fiber);

    for (const next of [fiber.child, fiber.sibling]) {
      if (next) {
        stack.push(next);
      }
    }
  }
}

function nameOf(fiber: RealFiber): string {
  if (fiber.tag === 3) {
    return "HostRoot";
  }

  if (fiber.tag === 6) {
    return "#text";
  }

  if (typeof fiber.type === "string") {
    return fiber.type;
  }

  if (typeof fiber.type === "function") {
    return fiber.type.name || "Anonymous";
  }

  return TAG_NAMES[fiber.tag] ?? `tag ${fiber.tag}`;
}

function toSnapshot(fiber: RealFiber): FiberSnapshot {
  const isComponent = fiber.tag === 0 || fiber.tag === 11 || fiber.tag === 15;
  const rootState = fiber.tag === 3 ? (fiber.memoizedState as { element?: unknown } | null) : null;

  return {
    id: idOf(fiber),
    tag: fiber.tag,
    tagName: TAG_NAMES[fiber.tag] ?? `tag ${fiber.tag}`,
    name: nameOf(fiber),
    key: fiber.key,
    index: fiber.index,
    returnId: !fiber.return ? null : idOf(fiber.return),
    childId: !fiber.child ? null : idOf(fiber.child),
    siblingId: !fiber.sibling ? null : idOf(fiber.sibling),
    alternateId: !fiber.alternate ? null : idOf(fiber.alternate),
    flags: fiber.flags,
    subtreeFlags: fiber.subtreeFlags,
    lanes: fiber.lanes,
    childLanes: fiber.childLanes,
    pendingProps: describe(fiber.pendingProps),
    memoizedProps: fiber.memoizedProps === null ? null : describe(fiber.memoizedProps),
    propsChanged: fiber.memoizedProps !== fiber.pendingProps,
    hooks: isComponent ? readHooks(fiber.memoizedState as RealHook | null) : [],
    effects: isComponent ? readEffects(fiber.updateQueue) : [],
    rootState: !rootState ? null : describe(rootState.element),
    rootPending: [],
    stateNode: fiber.tag === 3 ? "FiberRoot" : stateNodeLabel(fiber.stateNode),
    deletionIds: (fiber.deletions ?? []).map(idOf),
  };
}

function stateNodeLabel(node: unknown): string | null {
  if (!node) {
    return null;
  }

  return describe(node);
}

/** Real hooks carry no name. Infer the kind from the shape of the node, like tooling must. */
function inferKind(hook: RealHook): HookSnapshot["kind"] {
  const state = hook.memoizedState;

  if (hook.queue && typeof hook.queue.dispatch === "function") {
    return hook.queue.lastRenderedReducer?.name === "basicStateReducer" ? "useState" : "useReducer";
  }

  if (state && typeof state === "object" && "create" in state && "tag" in state) {
    return ((state as RealEffect).tag & 4) !== 0 ? "useLayoutEffect" : "useEffect";
  }

  if (
    state &&
    typeof state === "object" &&
    !Array.isArray(state) &&
    Object.keys(state).join() === "current"
  ) {
    return "useRef";
  }

  if (Array.isArray(state) && state.length === 2) {
    return typeof state[0] === "function" ? "useCallback" : "useMemo";
  }

  return "useRef";
}

function readHooks(first: RealHook | null): HookSnapshot[] {
  const hooks: HookSnapshot[] = [];
  let hook = first;

  while (hook && hooks.length < 50) {
    const kind = inferKind(hook);
    const isEffect = kind === "useEffect" || kind === "useLayoutEffect";

    hooks.push({
      index: hooks.length,
      kind,
      memoizedState: isEffect
        ? `Effect { deps: ${describe((hook.memoizedState as RealEffect).deps)} }`
        : describe(hook.memoizedState),
      baseState: describe(hook.baseState),
      hasQueue: !!hook.queue && typeof hook.queue.dispatch === "function",
      pending: readCircular(hook.queue?.pending ?? null),
      baseQueue: readCircular(hook.baseQueue),
    });
    hook = hook.next;
  }

  return hooks;
}

function readCircular(last: RealUpdate | null): UpdateSnapshot[] {
  const updates: UpdateSnapshot[] = [];

  if (!last) {
    return updates;
  }

  let update = last.next;

  while (update && updates.length < 50) {
    updates.push({
      id: updates.length + 1,
      lane: update.lane,
      action: describe(update.action),
      eagerState: update.hasEagerState ? describe(update.eagerState) : null,
    });

    if (update === last) {
      break;
    }

    update = update.next;
  }

  return updates;
}

function readEffects(queue: unknown): EffectSnapshot[] {
  const lastEffect = (queue as { lastEffect?: RealEffect | null } | null)?.lastEffect ?? null;
  const effects: EffectSnapshot[] = [];

  if (!lastEffect) {
    return effects;
  }

  let effect = lastEffect.next;

  while (effect && effects.length < 50) {
    effects.push({
      hookIndex: effects.length,
      kind: (effect.tag & 4) !== 0 ? "layout" : "passive",
      hasEffect: (effect.tag & 1) !== 0,
      deps: effect.deps === null ? null : describe(effect.deps),
      hasDestroy: typeof effect.inst?.destroy === "function",
    });

    if (effect === lastEffect) {
      break;
    }

    effect = effect.next;
  }

  return effects;
}
