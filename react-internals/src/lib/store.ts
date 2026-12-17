import { useSyncExternalStore } from "react";

export interface Store<T> {
  get: () => T;
  set: (next: T | ((previous: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

/** A tiny external store: plain state + listeners, read with `useSyncExternalStore`. */
export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    get: () => state,
    set: (next) => {
      const value = typeof next === "function" ? (next as (previous: T) => T)(state) : next;

      if (Object.is(value, state)) {
        return;
      }

      state = value;

      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export interface UseStoreOptions<T, S> {
  store: Store<T>;
  select: (state: T) => S;
}

export function useStore<T, S>({ store, select }: UseStoreOptions<T, S>): S {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.get()),
  );
}
