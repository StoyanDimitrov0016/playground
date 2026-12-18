import { createStore, type Store } from "~/lib/store";

export type LifecyclePhase = "action" | "render" | "commit" | "passive";

export interface LifecycleEntry {
  id: number;
  /** Which component logged it. */
  who: string;
  /** The method or hook that ran, such as "componentDidMount". */
  what: string;
  phase: LifecyclePhase;
}

export interface LifecycleLog {
  store: Store<LifecycleEntry[]>;
  log: (who: string, what: string, phase: LifecyclePhase) => void;
  clear: () => void;
}

/**
 * Collects lifecycle calls from the demo components. Calls made during render are buffered
 * and published in a microtask, because updating another component while React is rendering
 * is not allowed.
 */
export function createLifecycleLog(): LifecycleLog {
  const store = createStore<LifecycleEntry[]>([]);
  let buffer: LifecycleEntry[] = [];
  let nextId = 0;
  let flushQueued = false;

  const flush = (): void => {
    flushQueued = false;

    const pending = buffer;

    buffer = [];
    store.set((entries) => [...entries, ...pending]);
  };

  return {
    store,
    log: (who, what, phase) => {
      buffer.push({ id: nextId, who, what, phase });
      nextId += 1;

      if (!flushQueued) {
        flushQueued = true;
        queueMicrotask(flush);
      }
    },
    clear: () => {
      buffer = [];
      store.set([]);
    },
  };
}
