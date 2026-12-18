import { createEngine, type Engine, type Phase, type Step } from "~/engine";
import { createStore, type Store } from "~/lib/store";
import { compileJsx } from "~/sandbox/compile";
import { evaluateModule, formatLogValues } from "~/sandbox/evaluate";

import { getStageStops, type StageStop } from "./stage-stops";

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
  /** Set when "Next"/"Back" landed on a phase's stop: the phase the reader is looking at. */
  stage: Phase | null;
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
  /** Play through the next phase, step by step, and stop at its end. */
  nextStage: () => void;
  /** Jump back to the end of the previous phase. */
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
  stage: null,
  pendingWork: false,
  error: null,
  setupError: null,
  logs: [],
  version: 0,
};

const MAX_RUN_TO_IDLE = 20_000;
/** How long playing through one phase takes, whatever its number of steps. */
const STAGE_PLAY_MS = 900;
const MIN_STEP_MS = 16;
const MAX_STEP_MS = 160;

/**
 * Owns one engine instance and the playback cursor over its steps.
 * Plain TypeScript: React components only read `store` and call the actions.
 */
export function createLabSession(): LabSession {
  const store = createStore<LabState>(INITIAL_STATE);
  let engine: Engine | null = null;
  let unsubscribe: (() => void) | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let stageTarget: StageStop | null = null;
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

    // Stopped halfway through a phase: the label follows the step again.
    const target = stageTarget;
    const halfway = !!target && store.get().cursor !== target.index;

    stageTarget = null;
    store.set((state) => {
      if (!state.playing && !halfway) {
        return state;
      }

      return { ...state, playing: false, stage: halfway ? null : state.stage };
    });
  };

  /** Any move that is not "Next"/"Back" drops the phase label back to the step's own phase. */
  const leaveStage = (): void => {
    store.set((state) => (state.stage === null ? state : { ...state, stage: null }));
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
    store.set((state) => ({ ...state, playing: true, stage: null }));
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
    store.set((state) => ({ ...state, cursor: state.stepCount - 1, stage: null }));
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
        leaveStage();
        stepForward();
      }
    });

    nextEngine.mount(App as (props: Record<string, unknown>) => unknown);
    runToIdle();
  };

  /** Where the reader is, as a stop: the stage label if set, else the current step's phase. */
  const currentPhase = (): Phase | null => {
    const { cursor, stage } = store.get();

    return stage ?? steps()[cursor]?.phase ?? null;
  };

  const positionIn = (stops: readonly StageStop[]): number => {
    const { cursor } = store.get();
    const phase = currentPhase();

    return stops.findIndex((stop) => stop.index === cursor && stop.phase === phase);
  };

  const nextStage = (): void => {
    pause();

    let target: StageStop | null = null;
    let guard = 0;

    // Generate steps until the end of the next phase is known.
    while (guard < MAX_RUN_TO_IDLE) {
      const stops = getStageStops(steps(), !engine?.hasPendingWork());
      const position = positionIn(stops);
      const { cursor } = store.get();

      target =
        position >= 0
          ? (stops[position + 1] ?? null)
          : (stops.find((stop) => stop.index > cursor) ?? null);

      if (target || !advanceEngine()) {
        break;
      }

      sync();
      guard += 1;
    }

    sync();

    if (!target) {
      return;
    }

    const goal = target;
    const distance = goal.index - store.get().cursor;

    if (distance <= 0) {
      store.set((state) => ({ ...state, stage: goal.phase }));

      return;
    }

    stageTarget = goal;
    store.set((state) => ({ ...state, playing: true, stage: goal.phase }));

    const stepMs = Math.min(MAX_STEP_MS, Math.max(MIN_STEP_MS, STAGE_PLAY_MS / distance));

    timer = setInterval(() => {
      store.set((state) => ({ ...state, cursor: Math.min(state.cursor + 1, goal.index) }));

      if (store.get().cursor >= goal.index) {
        stopTimer();
        stageTarget = null;
        store.set((state) => ({ ...state, playing: false }));
      }
    }, stepMs);
  };

  const prevStage = (): void => {
    pause();

    const stops = getStageStops(steps(), !engine?.hasPendingWork());
    const position = positionIn(stops);
    const { cursor } = store.get();
    const earlier = stops.filter((stop) => stop.index < cursor);
    const target = position > 0 ? (stops[position - 1] ?? null) : (earlier.at(-1) ?? null);

    if (!target) {
      return;
    }

    store.set((state) => ({ ...state, cursor: target.index, stage: target.phase }));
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
      leaveStage();
      stepForward();
    },
    prev: () => {
      pause();
      store.set((state) => ({ ...state, cursor: Math.max(0, state.cursor - 1), stage: null }));
    },
    seek: (index) => {
      pause();
      store.set((state) => ({
        ...state,
        cursor: Math.max(0, Math.min(index, state.stepCount - 1)),
        stage: null,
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
