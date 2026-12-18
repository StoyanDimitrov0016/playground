import {
  HookHasEffect,
  HookLayout,
  HookPassive,
  isSubsetOfLanes,
  laneName,
  NoLane,
  Passive,
  Update,
} from "./constants";
import type { EngineContext } from "./context";
import { describe } from "./describe";
import { fiberName } from "./snapshot";
import type {
  Action,
  Effect,
  EffectCreate,
  Fiber,
  FunctionComponentType,
  FunctionComponentUpdateQueue,
  Hook,
  HookKind,
  HookQueue,
  HookUpdate,
  Props,
  Reducer,
} from "./types";
import { dispatchSetState } from "./update-queue";

/** Thrown for every "Rules of Hooks" violation the reconciler can detect. */
export class HookOrderError extends Error {
  override name = "HookOrderError";
}

export function basicStateReducer(state: unknown, action: Action): unknown {
  if (typeof action === "function") {
    return (action as (previous: unknown) => unknown)(state);
  }

  return action;
}

/**
 * ReactFiberHooks.js `renderWithHooks`.
 * React cannot look inside your component. It only swaps the dispatcher and then calls it.
 * Every hook call then walks one step along the linked list. Position is identity.
 */
export function renderWithHooks(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
  Component: FunctionComponentType,
  props: Props,
): unknown {
  const name = fiberName(workInProgress);
  const isMount = !current || current.memoizedState === null;

  ctx.currentlyRenderingFiber = workInProgress;
  ctx.currentHook = null;
  ctx.workInProgressHook = null;
  ctx.hookIndex = 0;
  workInProgress.memoizedState = null;
  workInProgress.updateQueue = null;
  ctx.dispatcher = isMount ? "HooksDispatcherOnMount" : "HooksDispatcherOnUpdate";

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "renderWithHooks",
    fiber: workInProgress,
    title: `Install ${ctx.dispatcher}, then call ${name}(props)`,
    detail: isMount
      ? `There is no current hook list yet, so every hook call will **append** a new node to \`fiber.memoizedState\`. The new list is built in the same order the hooks are called.`
      : `A current hook list exists (on \`fiber.alternate\`). Every hook call will **clone the next node** of that list. React matches hooks by call order alone.`,
  });

  let children = Component(props);
  let passes = 1;

  // ReactFiberHooks.js `renderWithHooksAgain`: a setState during render means the output is
  // already stale, so React calls the component again at once, before moving to any child.
  while (ctx.didScheduleRenderPhaseUpdate) {
    ctx.didScheduleRenderPhaseUpdate = false;

    if (passes >= RE_RENDER_LIMIT) {
      throw new Error(
        "Too many re-renders. React limits the number of renders to prevent an infinite loop.",
      );
    }

    passes += 1;
    ctx.currentHook = null;
    ctx.workInProgressHook = null;
    ctx.hookIndex = 0;
    workInProgress.updateQueue = null;
    ctx.dispatcher = "HooksDispatcherOnRerender";

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "renderWithHooksAgain",
      fiber: workInProgress,
      tone: "user",
      title: `Install HooksDispatcherOnRerender, call ${name}(props) again (pass ${passes})`,
      detail: `${name} called its own \`setState\` while rendering, so the result it just returned is already out of date. React does not continue to the children: it resets the hook cursor and calls ${name} again right away.\n\nThis pass **reuses the hook list built moments ago** instead of the one on screen, and each \`useState\` applies the updates queued during render. After ${RE_RENDER_LIMIT} passes React gives up with "Too many re-renders".`,
    });

    children = Component(props);
  }

  const lastHook = ctx.currentHook as Hook | null;
  const tooFewHooks = Boolean(lastHook?.next);

  ctx.dispatcher = "ContextOnlyDispatcher";
  ctx.currentlyRenderingFiber = null;
  ctx.currentHook = null;
  ctx.workInProgressHook = null;

  if (tooFewHooks) {
    throw new HookOrderError(
      "Rendered fewer hooks than expected. This may be caused by an accidental early return statement.",
    );
  }

  ctx.emit({
    pkg: "react",
    phase: "render",
    subphase: "beginWork",
    fn: "jsx",
    fiber: workInProgress,
    title: `${name} returned ${describe(children)}`,
    detail: `The return value is made of plain element objects created by \`jsx()\` (package **react**). Child components inside it have **not** been called yet. They each get their own fiber and are called when the work loop reaches them.\n\nThe dispatcher is back to \`ContextOnlyDispatcher\`, so calling a hook now would throw "Invalid hook call".`,
  });

  return children;
}

/** React's limit on render-phase re-runs before it reports an infinite loop. */
const RE_RENDER_LIMIT = 25;

function requireFiber(ctx: EngineContext): Fiber {
  const fiber = ctx.currentlyRenderingFiber;

  if (!fiber) {
    throw new Error(
      "Invalid hook call. Hooks can only be called inside of the body of a function component.",
    );
  }

  return fiber;
}

function mountWorkInProgressHook(ctx: EngineContext, kind: HookKind): Hook {
  const fiber = requireFiber(ctx);
  const hook: Hook = {
    memoizedState: null,
    baseState: null,
    baseQueue: null,
    queue: null,
    next: null,
    debugKind: kind,
  };

  if (!ctx.workInProgressHook) {
    fiber.memoizedState = hook;
  } else {
    ctx.workInProgressHook.next = hook;
  }

  ctx.workInProgressHook = hook;

  return hook;
}

function updateWorkInProgressHook(ctx: EngineContext, kind: HookKind): Hook {
  const fiber = requireFiber(ctx);
  const current = fiber.alternate;
  const nextCurrentHook = !ctx.currentHook
    ? ((current?.memoizedState as Hook | null) ?? null)
    : ctx.currentHook.next;

  if (ctx.dispatcher === "HooksDispatcherOnRerender") {
    return reuseWorkInProgressHook(ctx, fiber, nextCurrentHook, kind);
  }

  if (!nextCurrentHook) {
    throw new HookOrderError(
      `Rendered more hooks than during the previous render. Hook #${ctx.hookIndex - 1} (${kind}) has no matching node in the current list.`,
    );
  }

  if (nextCurrentHook.debugKind !== kind) {
    throw new HookOrderError(
      `React has detected a change in the order of Hooks called by ${fiberName(fiber)}. Hook #${ctx.hookIndex - 1} was ${nextCurrentHook.debugKind} in the previous render, now it is ${kind}. (DEV builds detect this by recording hook names; production React would silently read the wrong slot.)`,
    );
  }

  ctx.currentHook = nextCurrentHook;

  const hook: Hook = {
    memoizedState: nextCurrentHook.memoizedState,
    baseState: nextCurrentHook.baseState,
    baseQueue: nextCurrentHook.baseQueue,
    queue: nextCurrentHook.queue,
    next: null,
    debugKind: kind,
  };

  if (!ctx.workInProgressHook) {
    fiber.memoizedState = hook;
  } else {
    ctx.workInProgressHook.next = hook;
  }

  ctx.workInProgressHook = hook;

  return hook;
}

/**
 * During a re-run, the draft fiber already holds the list built by the previous pass, so the
 * cursor walks that list. The current cursor moves along too: effects compare against it.
 */
function reuseWorkInProgressHook(
  ctx: EngineContext,
  fiber: Fiber,
  nextCurrentHook: Hook | null,
  kind: HookKind,
): Hook {
  const nextHook = !ctx.workInProgressHook
    ? (fiber.memoizedState as Hook | null)
    : ctx.workInProgressHook.next;

  if (!nextHook) {
    throw new HookOrderError(
      `Rendered more hooks than during the previous render. Hook #${ctx.hookIndex - 1} (${kind}) has no matching node in the list.`,
    );
  }

  if (nextHook.debugKind !== kind) {
    throw new HookOrderError(
      `React has detected a change in the order of Hooks called by ${fiberName(fiber)}. Hook #${ctx.hookIndex - 1} was ${nextHook.debugKind} in the previous pass, now it is ${kind}.`,
    );
  }

  ctx.currentHook = nextCurrentHook;
  ctx.workInProgressHook = nextHook;

  return nextHook;
}

function takeHookIndex(ctx: EngineContext): number {
  const index = ctx.hookIndex;

  ctx.hookIndex += 1;

  return index;
}

// --- useState / useReducer -------------------------------------------------------------

export function useReducerImpl(
  ctx: EngineContext,
  kind: "useState" | "useReducer",
  reducer: Reducer,
  initialArg: unknown,
  init: ((arg: unknown) => unknown) | null,
): [unknown, (action: Action) => void] {
  if (ctx.dispatcher === "HooksDispatcherOnMount") {
    return mountReducer(ctx, kind, reducer, initialArg, init);
  }

  if (ctx.dispatcher === "HooksDispatcherOnRerender") {
    return rerenderReducer(ctx, kind, reducer);
  }

  return updateReducer(ctx, kind, reducer);
}

/** ReactFiberHooks.js `rerenderReducer`: apply only the updates queued during this render. */
function rerenderReducer(
  ctx: EngineContext,
  kind: "useState" | "useReducer",
  reducer: Reducer,
): [unknown, (action: Action) => void] {
  const index = takeHookIndex(ctx);
  const fiber = requireFiber(ctx);
  const hook = updateWorkInProgressHook(ctx, kind);
  const queue = hook.queue;

  if (!queue || !queue.dispatch) {
    throw new HookOrderError(`Hook #${index} has no update queue.`);
  }

  queue.lastRenderedReducer = reducer;

  const last = queue.pending;
  const previousState = hook.memoizedState;

  if (!last) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "rerenderReducer",
      fiber,
      hookIndex: index,
      title: `Hook #${index} ${kind}: nothing queued during render, keep ${describe(previousState)}`,
      detail: `The cursor reused the node from the previous pass. No render-phase update is waiting in its queue.`,
    });

    return [previousState, queue.dispatch];
  }

  queue.pending = null;

  let newState = previousState;
  const first = last.next;
  let update = first;

  do {
    if (!update) {
      break;
    }

    newState = reducer(newState, update.action);
    update = update.next;
  } while (update !== first);

  if (!Object.is(newState, previousState)) {
    ctx.didReceiveUpdate = true;
  }

  hook.memoizedState = newState;

  if (!hook.baseQueue) {
    hook.baseState = newState;
  }

  queue.lastRenderedState = newState;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "rerenderReducer",
    fiber,
    hookIndex: index,
    title: `Hook #${index} ${kind}: render-phase update ${describe(previousState)} → ${describe(newState)}`,
    detail: `The update was queued by a \`setState\` call during the previous pass. It is applied right here, in the same render, so the screen never shows the stale value.`,
  });

  return [newState, queue.dispatch];
}

function mountReducer(
  ctx: EngineContext,
  kind: "useState" | "useReducer",
  reducer: Reducer,
  initialArg: unknown,
  init: ((arg: unknown) => unknown) | null,
): [unknown, (action: Action) => void] {
  const index = takeHookIndex(ctx);
  const fiber = requireFiber(ctx);
  const hook = mountWorkInProgressHook(ctx, kind);

  let initialState = initialArg;

  if (init) {
    initialState = init(initialArg);
  } else if (kind === "useState" && typeof initialArg === "function") {
    initialState = (initialArg as () => unknown)();
  }

  const queue: HookQueue = {
    pending: null,
    lanes: 0,
    dispatch: null,
    lastRenderedReducer: reducer,
    lastRenderedState: initialState,
  };
  const dispatch = dispatchSetState.bind(null, ctx, fiber, queue);

  hook.memoizedState = initialState;
  hook.baseState = initialState;
  hook.queue = queue;
  queue.dispatch = dispatch;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: kind === "useState" ? "mountState" : "mountReducer",
    fiber,
    hookIndex: index,
    title: `Hook #${index} ${kind}: new node, state = ${describe(initialState)}`,
    detail: `A hook object \`{ memoizedState, baseState, baseQueue, queue, next }\` is appended to the list. \`queue\` gets a \`dispatch\` function bound to **this fiber and this queue**. That is why \`setState\` knows where to go without any name.`,
  });

  return [initialState, dispatch];
}

function updateReducer(
  ctx: EngineContext,
  kind: "useState" | "useReducer",
  reducer: Reducer,
): [unknown, (action: Action) => void] {
  const index = takeHookIndex(ctx);
  const fiber = requireFiber(ctx);
  const hook = updateWorkInProgressHook(ctx, kind);
  const queue = hook.queue;
  const currentHook = ctx.currentHook;

  if (!queue || !currentHook || !queue.dispatch) {
    throw new HookOrderError(`Hook #${index} has no update queue.`);
  }

  queue.lastRenderedReducer = reducer;

  let baseQueue = currentHook.baseQueue;
  const pending = queue.pending;

  if (pending) {
    if (baseQueue) {
      const baseFirst = baseQueue.next;
      const pendingFirst = pending.next;

      baseQueue.next = pendingFirst;
      pending.next = baseFirst;
    }

    baseQueue = pending;
    currentHook.baseQueue = pending;
    queue.pending = null;
  }

  if (!baseQueue) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "updateReducer",
      fiber,
      hookIndex: index,
      title: `Hook #${index} ${kind}: no updates, keep ${describe(hook.memoizedState)}`,
      detail: `The cursor moved to the next node of the current list and cloned it. Its queue is empty, so the state is reused as is.`,
    });

    return [hook.memoizedState, queue.dispatch];
  }

  const previousState = hook.memoizedState;
  const result = processUpdateQueue(ctx, fiber, hook, baseQueue, reducer, index);

  hook.memoizedState = result.newState;
  hook.baseState = result.newBaseState;
  hook.baseQueue = result.newBaseQueue;
  queue.lastRenderedState = result.newState;

  const changed = !Object.is(result.newState, previousState);

  if (changed) {
    ctx.didReceiveUpdate = true;
  }

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "updateReducer",
    fiber,
    hookIndex: index,
    tone: changed ? "default" : "bailout",
    title: changed
      ? `Hook #${index} ${kind}: ${describe(previousState)} → ${describe(result.newState)}`
      : `Hook #${index} ${kind}: result is the same value (${describe(result.newState)})`,
    detail: changed
      ? `\`Object.is(new, old)\` is false, so \`didReceiveUpdate = true\`. The component's output must be reconciled.`
      : `\`Object.is\` says nothing changed. If no other hook or prop changed either, React throws this render's output away and bails out (the component **did** run, but its children are not reconciled).`,
  });

  return [result.newState, queue.dispatch];
}

interface ProcessResult {
  newState: unknown;
  newBaseState: unknown;
  newBaseQueue: HookUpdate | null;
}

function processUpdateQueue(
  ctx: EngineContext,
  fiber: Fiber,
  hook: Hook,
  baseQueue: HookUpdate,
  reducer: Reducer,
  index: number,
): ProcessResult {
  const first = baseQueue.next;

  let newState = hook.baseState;
  let newBaseState: unknown = null;
  let newBaseFirst: HookUpdate | null = null;
  let newBaseLast: HookUpdate | null = null;
  let update = first;

  while (update) {
    const clone: HookUpdate = { ...update, next: null };

    if (!isSubsetOfLanes(ctx.renderLanes, update.lane)) {
      if (!newBaseLast) {
        newBaseFirst = clone;
        newBaseState = newState;
      } else {
        newBaseLast.next = clone;
      }

      newBaseLast = clone;
      fiber.lanes |= update.lane;

      ctx.emit({
        pkg: "react-reconciler",
        phase: "render",
        subphase: "beginWork",
        fn: "updateReducer",
        fiber,
        hookIndex: index,
        tone: "bailout",
        title: `Skip update #${update.id} (${laneName(update.lane)} is not in this render)`,
        detail: `This render only processes **${laneName(ctx.renderLanes)}**. The update stays in \`baseQueue\` and its lane is put back on \`fiber.lanes\`, so a later render picks it up. Everything after it is also kept, so the updates still apply in order.`,
      });
    } else {
      if (newBaseLast) {
        clone.lane = NoLane;
        newBaseLast.next = clone;
        newBaseLast = clone;
      }

      const before = newState;

      newState = update.hasEagerState ? update.eagerState : reducer(newState, update.action);

      ctx.emit({
        pkg: "react-reconciler",
        phase: "render",
        subphase: "beginWork",
        fn: "updateReducer",
        fiber,
        hookIndex: index,
        title: `Apply update #${update.id}: ${describe(before)} → ${describe(newState)}`,
        detail: `Action \`${describe(update.action)}\` (${laneName(update.lane)}).${update.hasEagerState ? " Its result was already computed eagerly in `dispatchSetState`, so it is reused." : ""}`,
      });
    }

    update = update.next;

    if (update === first) {
      break;
    }
  }

  if (!newBaseLast) {
    newBaseState = newState;
  } else {
    newBaseLast.next = newBaseFirst;
  }

  return { newState, newBaseState, newBaseQueue: newBaseLast };
}

// --- useEffect / useLayoutEffect --------------------------------------------------------

function pushEffect(
  fiber: Fiber,
  tag: number,
  create: EffectCreate,
  inst: Effect["inst"],
  deps: unknown[] | null,
  hookIndex: number,
): Effect {
  const effect: Effect = { tag, create, inst, deps, next: null, debugHookIndex: hookIndex };
  let queue = fiber.updateQueue as FunctionComponentUpdateQueue | null;

  if (!queue) {
    queue = { lastEffect: null };
    fiber.updateQueue = queue;
  }

  const lastEffect = queue.lastEffect;

  if (!lastEffect) {
    effect.next = effect;
  } else {
    effect.next = lastEffect.next;
    lastEffect.next = effect;
  }

  queue.lastEffect = effect;

  return effect;
}

export function areHookInputsEqual(next: unknown[], previous: unknown[] | null): boolean {
  if (!previous) {
    return false;
  }

  for (let index = 0; index < previous.length && index < next.length; index += 1) {
    if (!Object.is(next[index], previous[index])) {
      return false;
    }
  }

  return true;
}

export function useEffectImpl(
  ctx: EngineContext,
  kind: "useEffect" | "useLayoutEffect",
  create: EffectCreate,
  deps: unknown[] | null,
): void {
  const index = takeHookIndex(ctx);
  const fiber = requireFiber(ctx);
  const isLayout = kind === "useLayoutEffect";
  const fiberFlag = isLayout ? Update : Passive;
  const hookFlag = isLayout ? HookLayout : HookPassive;
  const when = isLayout
    ? "during commit, right after the DOM is mutated and **before the browser paints**"
    : "after commit, in `flushPassiveEffects` (usually **after the browser paints**)";

  if (ctx.dispatcher === "HooksDispatcherOnMount") {
    const hook = mountWorkInProgressHook(ctx, kind);

    fiber.flags |= fiberFlag;
    hook.memoizedState = pushEffect(
      fiber,
      HookHasEffect | hookFlag,
      create,
      { destroy: null },
      deps,
      index,
    );

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: isLayout ? "mountLayoutEffect" : "mountEffect",
      fiber,
      hookIndex: index,
      tone: "effect",
      title: `Hook #${index} ${kind}: queue effect (first mount)`,
      detail: `The effect is **not run now**. An \`Effect\` object is pushed onto the circular list \`fiber.updateQueue.lastEffect\` with \`HasEffect\`, and the fiber gets the \`${isLayout ? "Update" : "Passive"}\` flag. It will run ${when}.`,
    });

    return;
  }

  const hook = updateWorkInProgressHook(ctx, kind);
  const inst = (hook.memoizedState as Effect).inst;
  // Compare with the effect on screen, not with an earlier pass of this same render.
  const previous = ctx.currentHook ? (ctx.currentHook.memoizedState as Effect) : null;

  if (deps && previous && areHookInputsEqual(deps, previous.deps)) {
    hook.memoizedState = pushEffect(fiber, hookFlag, create, inst, deps, index);

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: isLayout ? "updateLayoutEffect" : "updateEffect",
      fiber,
      hookIndex: index,
      tone: "bailout",
      title: `Hook #${index} ${kind}: deps ${describe(deps)} unchanged, skip`,
      detail: `The effect is still pushed (to keep the list aligned) but **without** \`HasEffect\`, so commit will neither clean it up nor run it again.`,
    });

    return;
  }

  fiber.flags |= fiberFlag;
  hook.memoizedState = pushEffect(fiber, HookHasEffect | hookFlag, create, inst, deps, index);

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: isLayout ? "updateLayoutEffect" : "updateEffect",
    fiber,
    hookIndex: index,
    tone: "effect",
    title: `Hook #${index} ${kind}: deps changed ${describe(previous ? previous.deps : null)} → ${describe(deps)}`,
    detail: `Pushed **with** \`HasEffect\`. During commit, the previous cleanup (stored in the shared \`inst.destroy\`) runs first, then the new effect, ${when}.`,
  });
}

// --- useRef / useMemo / useCallback ----------------------------------------------------

export function useRefImpl(ctx: EngineContext, initialValue: unknown): { current: unknown } {
  const index = takeHookIndex(ctx);
  const fiber = requireFiber(ctx);

  if (ctx.dispatcher === "HooksDispatcherOnMount") {
    const hook = mountWorkInProgressHook(ctx, "useRef");
    const ref = { current: initialValue };

    hook.memoizedState = ref;

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: "mountRef",
      fiber,
      hookIndex: index,
      title: `Hook #${index} useRef: new node holding { current: ${describe(initialValue)} }`,
      detail: `A ref is just a mutable object stored in the hook node. Mutating \`ref.current\` never schedules a render.`,
    });

    return ref;
  }

  const hook = updateWorkInProgressHook(ctx, "useRef");
  const ref = hook.memoizedState as { current: unknown };

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: "updateRef",
    fiber,
    hookIndex: index,
    title: `Hook #${index} useRef: same object, current = ${describe(ref.current)}`,
  });

  return ref;
}

export function useMemoImpl(
  ctx: EngineContext,
  kind: "useMemo" | "useCallback",
  compute: () => unknown,
  deps: unknown[] | null,
): unknown {
  const index = takeHookIndex(ctx);
  const fiber = requireFiber(ctx);

  if (ctx.dispatcher === "HooksDispatcherOnMount") {
    const hook = mountWorkInProgressHook(ctx, kind);
    const value = compute();

    hook.memoizedState = [value, deps];

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: kind === "useMemo" ? "mountMemo" : "mountCallback",
      fiber,
      hookIndex: index,
      title: `Hook #${index} ${kind}: cache ${describe(value)}`,
      detail: `Stored as the tuple \`[value, deps]\` in \`hook.memoizedState\`.`,
    });

    return value;
  }

  const hook = updateWorkInProgressHook(ctx, kind);
  const [previousValue, previousDeps] = hook.memoizedState as [unknown, unknown[] | null];

  if (deps && areHookInputsEqual(deps, previousDeps)) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "beginWork",
      fn: kind === "useMemo" ? "updateMemo" : "updateCallback",
      fiber,
      hookIndex: index,
      tone: "bailout",
      title: `Hook #${index} ${kind}: deps unchanged, reuse cached value`,
    });

    return previousValue;
  }

  const value = compute();

  hook.memoizedState = [value, deps];

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "beginWork",
    fn: kind === "useMemo" ? "updateMemo" : "updateCallback",
    fiber,
    hookIndex: index,
    title: `Hook #${index} ${kind}: deps changed, recompute → ${describe(value)}`,
  });

  return value;
}
