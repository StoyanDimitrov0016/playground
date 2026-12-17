import { createEngine, type Engine, type Step } from "~/engine";
import { createStore, type Store } from "~/lib/store";
import { compileJsx } from "~/sandbox/compile";
import { evaluateModule, formatLogValues } from "~/sandbox/evaluate";

export const SPEEDS = [
  { label: "0.25×", ms: 1200 },
  { label: "0.5×", ms: 600 },
  { label: "1×", ms: 300 },
  { label: "3×", ms: 100 },
] as const;

export interface LogEntry {
  id: number;
  text: string;
}

export interface LabState {
  steps: readonly Step[];
  stepCount: number;
  cursor: number;
  playing: boolean;
  speedMs: number;
  pendingWork: boolean;
  error: string | null;
  setupError: string | null;
  logs: LogEntry[];
  version: number;
}

export interface LabSession {
  store: Store<LabState>;
  getStep: (index: number) => Step | null;
  getSteps: () => readonly Step[];
  load: (source: string, container: HTMLElement) => void;
  next: () => void;
  prev: () => void;
  seek: (index: number) => void;
  togglePlay: () => void;
  pause: () => void;
  runToIdle: () => void;
  /** Jump to the first step of the next phase, ignoring beginWork/completeWork flips. */
  nextStage: () => void;
  /** Jump back to the start of this phase, or of the previous one when already there. */
  prevStage: () => void;
  setSpeed: (ms: number) => void;
  dispose: () => void;
}

const INITIAL_STATE: LabState = {
  steps: [],
  stepCount: 0,
  cursor: -1,
  playing: false,
  speedMs: 300,
  pendingWork: false,
  error: null,
  setupError: null,
  logs: [],
  version: 0,
};

const MAX_RUN_TO_IDLE = 20_000;

/**
 * Owns one engine instance and the playback cursor over its steps.
 * Plain TypeScript: React components only read `store` and call the actions.
 */
export function createLabSession(): LabSession {
  const store = createStore<LabState>(INITIAL_STATE);
  let engine: Engine | null = null;
  let unsubscribe: (() => void) | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let driving = false;

  /** Engine notifications caused by our own `advance()` calls must not trigger autoplay. */
  const advanceEngine = (): boolean => {
    if (!engine) {
      return false;
    }

    driving = true;

    try {
      return engine.advance();
    } finally {
      driving = false;
    }
  };

  const steps = (): readonly Step[] => (!engine ? [] : engine.getSteps());

  const sync = (): void => {
    if (!engine) {
      return;
    }

    const current = engine;

    const all = current.getSteps();

    store.set((state) => ({
      ...state,
      steps: state.stepCount === all.length ? state.steps : [...all],
      stepCount: all.length,
      pendingWork: current.hasPendingWork(),
      error: current.getError(),
    }));
  };

  const stopTimer = (): void => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  const pause = (): void => {
    stopTimer();
    store.set((state) => (state.playing ? { ...state, playing: false } : state));
  };

  /** Move one step forward, asking the engine for more work at the end of the log. */
  const stepForward = (): boolean => {
    const { cursor } = store.get();

    if (cursor < steps().length - 1) {
      store.set((state) => ({ ...state, cursor: state.cursor + 1 }));

      return true;
    }

    if (!advanceEngine()) {
      return false;
    }

    sync();
    store.set((state) => ({ ...state, cursor: Math.min(state.cursor + 1, state.stepCount - 1) }));

    return true;
  };

  const startTimer = (): void => {
    stopTimer();
    timer = setInterval(() => {
      if (!stepForward()) {
        pause();
      }
    }, store.get().speedMs);
  };

  const play = (): void => {
    store.set((state) => ({ ...state, playing: true }));
    startTimer();
  };

  const runToIdle = (): void => {
    pause();

    let guard = 0;

    while (engine?.hasPendingWork() && guard < MAX_RUN_TO_IDLE) {
      advanceEngine();
      guard += 1;
    }

    sync();
    store.set((state) => ({ ...state, cursor: state.stepCount - 1 }));
  };

  const load = (source: string, container: HTMLElement): void => {
    pause();
    unsubscribe?.();
    engine?.dispose();
    engine = null;

    const logs: LogEntry[] = [];
    const nextEngine = createEngine({
      container,
      onUserLog: (message) => {
        logs.push({ id: logs.length, text: message });
        store.set((state) => ({ ...state, logs: [...logs] }));
      },
    });

    engine = nextEngine;
    store.set((state) => ({
      ...INITIAL_STATE,
      speedMs: state.speedMs,
      version: state.version + 1,
    }));

    const compiled = compileJsx(source);

    if (!compiled.ok) {
      store.set((state) => ({ ...state, setupError: compiled.error }));

      return;
    }

    const evaluated = evaluateModule(
      compiled.result.runnable,
      { react: nextEngine.react, "react/jsx-runtime": nextEngine.jsxRuntime },
      {
        log: (...values) => nextEngine.ctx.userLog(formatLogValues(values)),
        setTimeout: (callback) => nextEngine.queueTimer(callback, "setTimeout callback"),
      },
    );

    if (!evaluated.ok) {
      store.set((state) => ({ ...state, setupError: evaluated.error }));

      return;
    }

    const App = evaluated.exports.default;

    if (typeof App !== "function") {
      store.set((state) => ({ ...state, setupError: "Add `export default function App()`." }));

      return;
    }

    unsubscribe = nextEngine.subscribe(() => {
      sync();

      if (driving) {
        return;
      }

      const state = store.get();
      const atEnd = state.cursor >= state.stepCount - 1;

      // Something outside the lab (a click, a timer) queued work: take ONE step into it and
      // wait, so the reader walks through the phases instead of watching them fly by.
      if (state.pendingWork && atEnd && !state.playing) {
        stepForward();
      }
    });

    nextEngine.mount(App as (props: Record<string, unknown>) => unknown);
    runToIdle();
  };

  const nextStage = (): void => {
    pause();

    const startPhase = steps()[store.get().cursor]?.phase ?? null;

    while (stepForward()) {
      const current = steps()[store.get().cursor] ?? null;

      if (current?.phase !== startPhase) {
        return;
      }
    }
  };

  const prevStage = (): void => {
    pause();

    const all = steps();
    let index = Math.max(0, store.get().cursor - 1);
    const phase = all[index]?.phase ?? null;

    while (index > 0 && all[index - 1]?.phase === phase) {
      index -= 1;
    }

    store.set((state) => ({ ...state, cursor: index }));
  };

  return {
    store,
    nextStage,
    prevStage,
    getStep: (index) => steps()[index] ?? null,
    getSteps: steps,
    load,
    next: () => {
      pause();
      stepForward();
    },
    prev: () => {
      pause();
      store.set((state) => ({ ...state, cursor: Math.max(0, state.cursor - 1) }));
    },
    seek: (index) => {
      pause();
      store.set((state) => ({
        ...state,
        cursor: Math.max(0, Math.min(index, state.stepCount - 1)),
      }));
    },
    togglePlay: () => {
      if (store.get().playing) {
        pause();

        return;
      }

      play();
    },
    pause,
    runToIdle,
    setSpeed: (ms) => {
      store.set((state) => ({ ...state, speedMs: ms }));

      if (store.get().playing) {
        startTimer();
      }
    },
    dispose: () => {
      pause();
      unsubscribe?.();
      engine?.dispose();
      engine = null;
    },
  };
}
