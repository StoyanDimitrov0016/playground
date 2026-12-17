import { useState } from "react";

export interface TourStop<Id extends string> {
  id: Id;
  title: string;
  body: string;
}

export interface UseTourOptions<Id extends string> {
  storageKey: string;
  stops: ReadonlyArray<TourStop<Id>>;
}

export interface Tour<Id extends string> {
  active: TourStop<Id> | null;
  index: number;
  total: number;
  start: () => void;
  next: () => void;
  close: () => void;
}

function hasSeen(storageKey: string): boolean {
  try {
    return localStorage.getItem(storageKey) === "1";
  } catch {
    return true;
  }
}

function markSeen(storageKey: string): void {
  try {
    localStorage.setItem(storageKey, "1");
  } catch {
    // Private mode or storage disabled: the tour just shows again next time.
  }
}

/** A short sequence of tips. Starts by itself the first time, then only on request. */
export function useTour<Id extends string>({ storageKey, stops }: UseTourOptions<Id>): Tour<Id> {
  const [index, setIndex] = useState<number | null>(() => (hasSeen(storageKey) ? null : 0));

  const close = (): void => {
    markSeen(storageKey);
    setIndex(null);
  };

  return {
    active: index === null ? null : (stops[index] ?? null),
    index: index ?? 0,
    total: stops.length,
    start: () => setIndex(0),
    next: () => {
      if (index === null || index >= stops.length - 1) {
        close();

        return;
      }

      setIndex(index + 1);
    },
    close,
  };
}
