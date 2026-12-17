import { HostRoot, laneName, SyncLane } from "./constants";
import {
  createContext,
  queueMacrotask,
  type EngineContext,
  type LoopTask,
  type Step,
  type StepInput,
  type Work,
} from "./context";
import { createElement, Fragment, jsx } from "./element";
import { createHostRootFiber } from "./fiber";
import { basicStateReducer, useEffectImpl, useMemoImpl, useReducerImpl, useRefImpl } from "./hooks";
import { collectListeners } from "./host-dom";
import { captureSnapshot } from "./snapshot";
import type {
  EffectCreate,
  FiberRoot,
  FunctionComponentType,
  HostRootUpdateQueue,
  Reducer,
} from "./types";
import { requestUpdateLane } from "./update-queue";
import { scheduleUpdateOnFiber } from "./work-loop";

export interface Engine {
  ctx: EngineContext;
  react: Record<string, unknown>;
  jsxRuntime: Record<string, unknown>;
  getSteps: () => readonly Step[];
  subscribe: (listener: () => void) => () => void;
  advance: () => boolean;
  hasPendingWork: () => boolean;
  getError: () => string | null;
  mount: (App: FunctionComponentType) => void;
  queueTimer: (callback: () => void, label: string) => void;
  dispose: () => void;
}

export interface CreateEngineOptions {
  container: HTMLElement;
  onUserLog: (message: string) => void;
}

const MAX_ADVANCE_ITERATIONS = 10_000;

export function createEngine({ container, onUserLog }: CreateEngineOptions): Engine {
  const ctx = createContext();
  const listeners = new Set<() => void>();
  let error: string | null = null;

  const notify = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  ctx.emit = (input: StepInput): void => {
    const step: Step = {
      index: ctx.steps.length,
      pkg: input.pkg,
      phase: input.phase,
      subphase: input.subphase ?? null,
      fn: input.fn,
      title: input.title,
      detail: input.detail ?? null,
      fiberId: input.fiber?.id ?? null,
      hookIndex: input.hookIndex ?? null,
      tone: input.tone ?? "default",
      snapshot: captureSnapshot(ctx),
    };

    ctx.steps.push(step);
  };

  ctx.userLog = (message: string): void => {
    onUserLog(message);

    ctx.emit({
      pkg: "browser",
      phase: ctx.executionContext === "passive" ? "passive" : "commit",
      fn: "console.log",
      tone: "user",
      title: `Your code logged: ${message}`,
    });
  };

  const onClick = (event: MouseEvent): void => {
    if (error) {
      return;
    }

    const target = event.target;

    queueMacrotask(ctx, "click event", "browser", () =>
      dispatchDiscreteEvent(ctx, container, target),
    );
    notify();
  };

  container.addEventListener("click", onClick);

  const needsIdleStep = (): boolean => {
    const last = ctx.steps.at(-1) ?? null;

    return !!last && last.phase !== "idle";
  };

  const runOnce = (): boolean => {
    if (ctx.running) {
      const result = ctx.running.work.next();

      if (result.done) {
        ctx.running = null;
      }

      return true;
    }

    const microtask = ctx.microtasks.shift();

    if (microtask) {
      ctx.running = { task: microtask, work: microtask.run() };

      ctx.emit({
        pkg: "browser",
        phase: "schedule",
        fn: "microtask checkpoint",
        title: `Run microtask: ${microtask.label}`,
        detail:
          "The current task (and its whole call stack) has finished. Before anything else, the browser drains the microtask queue.",
      });

      return true;
    }

    if (ctx.domDirty) {
      ctx.domDirty = false;

      ctx.emit({
        pkg: "browser",
        phase: "paint",
        fn: "rendering opportunity",
        tone: "paint",
        title: "Browser: style, layout, paint",
        detail:
          "The task and microtask queues are empty for now, so the browser takes a rendering opportunity. **Only now** does the user see the new DOM. Every DOM mutation from the commit becomes visible at once.",
      });

      return true;
    }

    const task = takeNextMacrotask(ctx);

    if (task) {
      ctx.running = { task, work: task.run() };

      ctx.emit({
        pkg: "browser",
        phase: task.queuedBy === "scheduler" ? "schedule" : "trigger",
        fn: "event loop",
        title: `Event loop picks task: ${task.label}`,
      });

      return true;
    }

    if (needsIdleStep()) {
      ctx.emit({
        pkg: "browser",
        phase: "idle",
        fn: "event loop",
        title: "Nothing left to do",
        detail:
          "All queues are empty. React is idle until something calls `setState` or `root.render()` again.",
      });

      return true;
    }

    return false;
  };

  const advance = (): boolean => {
    if (error) {
      return false;
    }

    const before = ctx.steps.length;
    let iterations = 0;

    try {
      while (ctx.steps.length === before) {
        iterations += 1;

        if (!runOnce() || iterations > MAX_ADVANCE_ITERATIONS) {
          break;
        }
      }
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
      crash(ctx, container, error);
    }

    const advanced = ctx.steps.length > before;

    if (advanced) {
      notify();
    }

    return advanced;
  };

  const mount = (App: FunctionComponentType): void => {
    const root = createRoot(ctx, container);

    updateContainer(ctx, root, jsx(App, {}));
    notify();
  };

  const queueTimer = (callback: () => void, label: string): void => {
    queueMacrotask(ctx, label, "browser", function* timerTask(): Work {
      ctx.emit({
        pkg: "browser",
        phase: "trigger",
        fn: "setTimeout",
        tone: "user",
        title: `Timer fires: ${label}`,
        detail:
          "No React event is being dispatched, so updates made here get **DefaultLane**, not SyncLane.",
      });

      yield;
      callback();
      yield;
    });

    notify();
  };

  return {
    ctx,
    react: createReactPackage(ctx),
    jsxRuntime: { jsx, jsxs: jsx, Fragment },
    getSteps: () => ctx.steps,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    advance,
    hasPendingWork: () =>
      !error &&
      (ctx.running !== null ||
        ctx.microtasks.length > 0 ||
        ctx.macrotasks.length > 0 ||
        ctx.domDirty ||
        needsIdleStep()),
    getError: () => error,
    mount,
    queueTimer,
    dispose: () => {
      container.removeEventListener("click", onClick);
      container.replaceChildren();
      listeners.clear();
    },
  };
}

/** Browsers give user input its own, higher priority task source. */
function takeNextMacrotask(ctx: EngineContext): LoopTask | null {
  const inputIndex = ctx.macrotasks.findIndex((task) => task.label === "click event");
  const index = inputIndex === -1 ? 0 : inputIndex;
  const [task] = ctx.macrotasks.splice(index, 1);

  return task ?? null;
}

function crash(ctx: EngineContext, container: HTMLElement, message: string): void {
  ctx.running = null;
  ctx.microtasks = [];
  ctx.macrotasks = [];
  ctx.workInProgress = null;
  ctx.workInProgressRoot = null;
  ctx.dispatcher = "ContextOnlyDispatcher";
  container.replaceChildren();

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    fn: "handleThrow",
    tone: "error",
    title: `Uncaught error: ${message}`,
    detail:
      "There is no error boundary, so React unmounts the whole root and the screen goes blank. Edit the code to fix it and restart.",
  });
}

/** react-dom/client `createRoot`: FiberRoot + the HostRoot fiber. */
function createRoot(ctx: EngineContext, container: HTMLElement): FiberRoot {
  const hostRootFiber = createHostRootFiber(ctx);
  const root: FiberRoot = {
    containerInfo: container,
    current: hostRootFiber,
    pendingLanes: 0,
    callbackNode: null,
    callbackPriority: 0,
  };
  const queue: HostRootUpdateQueue = { pending: [] };

  hostRootFiber.stateNode = root;
  hostRootFiber.memoizedState = { element: null };
  hostRootFiber.updateQueue = queue;
  ctx.root = root;

  ctx.emit({
    pkg: "react-dom",
    phase: "trigger",
    fn: "createRoot",
    fiber: hostRootFiber,
    title: "createRoot(container): FiberRoot + HostRoot fiber",
    detail:
      "`FiberRoot` is the long-lived object that owns the container (`root.current`, `pendingLanes`, the scheduled callback). The **HostRoot fiber** is the top of the fiber tree. react-dom also attaches one listener per event type to the container. That is event delegation: no listener is ever put on your buttons.",
  });

  return root;
}

/** `root.render(element)` → `updateContainer`. */
function updateContainer(ctx: EngineContext, root: FiberRoot, element: unknown): void {
  const fiber = root.current;
  const lane = requestUpdateLane(ctx, fiber);
  const queue = fiber.updateQueue as HostRootUpdateQueue;

  queue.pending.push({ lane, element });
  fiber.lanes |= lane;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "trigger",
    fn: "updateContainer",
    fiber,
    title: "root.render(<App />): enqueue an update on the HostRoot",
    detail: `The element \`<App />\` is stored as the payload of an update in ${laneName(lane)}. \`App\` has **not** been called. React only knows "the root should show this element".`,
  });

  if (fiber.tag === HostRoot) {
    scheduleUpdateOnFiber(ctx, root, fiber, lane);
  }
}

/** react-dom `dispatchDiscreteEvent` → `dispatchEvent` → `batchedUpdates`. */
function* dispatchDiscreteEvent(
  ctx: EngineContext,
  container: HTMLElement,
  target: EventTarget | null,
): Work {
  const handlers = collectListeners(container, target, "onClick");

  ctx.emit({
    pkg: "react-dom",
    phase: "trigger",
    fn: "dispatchDiscreteEvent",
    title: `Root listener caught "click": ${handlers.length} onClick handler(s) on the path`,
    detail:
      "The native event bubbled up to the root container. react-dom walks from `event.target` to the root and reads the `onClick` props it stored on each DOM node (`accumulateSinglePhaseListeners`). Then it creates one SyntheticEvent.",
  });

  yield;

  ctx.currentUpdatePriority = SyncLane;
  ctx.currentEventLabel = "click";
  ctx.executionContext = "event";

  ctx.emit({
    pkg: "react-dom",
    phase: "trigger",
    fn: "setCurrentUpdatePriority",
    title: "Priority = DiscreteEventPriority (SyncLane) while handlers run",
    detail:
      "Any `setState` inside the handlers will ask react-dom for the current priority and get SyncLane.",
  });

  yield;

  for (const { node, listener } of handlers) {
    const syntheticEvent = {
      type: "click",
      target,
      currentTarget: node,
      preventDefault: () => {},
      stopPropagation: () => {},
    };

    ctx.emit({
      pkg: "react-dom",
      phase: "trigger",
      fn: "processDispatchQueue",
      tone: "user",
      title: `Call your onClick on <${node.tagName.toLowerCase()}>`,
    });

    listener(syntheticEvent);

    yield;
  }

  ctx.currentUpdatePriority = 0;
  ctx.currentEventLabel = null;
  ctx.executionContext = "none";

  ctx.emit({
    pkg: "react-dom",
    phase: "trigger",
    fn: "batchedUpdates",
    tone: "batch",
    title: `Handlers done: ${ctx.concurrentQueues.length} update(s) waiting, nothing rendered yet`,
    detail:
      "Every `setState` above only queued an update. The render happens once, in the microtask that the first update scheduled.",
  });

  yield;
}

/** Package `react`: the public hooks only forward to the current dispatcher. */
function createReactPackage(ctx: EngineContext): Record<string, unknown> {
  const guard = (name: string): void => {
    if (ctx.dispatcher === "ContextOnlyDispatcher") {
      throw new Error(
        `Invalid hook call: ${name} was called outside of a component's render (ReactSharedInternals.H is ContextOnlyDispatcher).`,
      );
    }
  };

  const react = {
    createElement,
    Fragment,
    useState: (initial: unknown) => {
      guard("useState");

      return useReducerImpl(ctx, "useState", basicStateReducer, initial, null);
    },
    useReducer: (reducer: Reducer, initialArg: unknown, init?: (arg: unknown) => unknown) => {
      guard("useReducer");

      return useReducerImpl(ctx, "useReducer", reducer, initialArg, init ?? null);
    },
    useEffect: (create: EffectCreate, deps?: unknown[]) => {
      guard("useEffect");
      useEffectImpl(ctx, "useEffect", create, deps ?? null);
    },
    useLayoutEffect: (create: EffectCreate, deps?: unknown[]) => {
      guard("useLayoutEffect");
      useEffectImpl(ctx, "useLayoutEffect", create, deps ?? null);
    },
    useRef: (initial: unknown) => {
      guard("useRef");

      return useRefImpl(ctx, initial);
    },
    useMemo: (compute: () => unknown, deps?: unknown[]) => {
      guard("useMemo");

      return useMemoImpl(ctx, "useMemo", compute, deps ?? null);
    },
    useCallback: (callback: unknown, deps?: unknown[]) => {
      guard("useCallback");

      return useMemoImpl(ctx, "useCallback", () => callback, deps ?? null);
    },
  };

  return { ...react, default: react };
}
