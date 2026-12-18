import { useEffect, useState } from "react";

export interface UseTreeWalkOptions {
  total: number;
  /** Milliseconds each step stays on screen while playing. */
  interval: number;
}

export interface TreeWalk {
  /** -1 before the first step. */
  cursor: number;
  playing: boolean;
  next: () => void;
  prev: () => void;
  reset: () => void;
  togglePlay: () => void;
}

/** Steps through the walk by hand, or plays it in a loop that starts over after the last step. */
export function useTreeWalk({ total, interval }: UseTreeWalkOptions): TreeWalk {
  const [cursor, setCursor] = useState(-1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) {
      return;
    }

    const timer = setInterval(() => {
      // Past the last step the loop shows the untouched tree once, then begins again.
      setCursor((value) => (value >= total - 1 ? -1 : value + 1));
    }, interval);

    return () => clearInterval(timer);
  }, [playing, total, interval]);

  return {
    cursor,
    playing,
    next: () => {
      setPlaying(false);
      setCursor((value) => Math.min(value + 1, total - 1));
    },
    prev: () => {
      setPlaying(false);
      setCursor((value) => Math.max(value - 1, -1));
    },
    reset: () => {
      setPlaying(false);
      setCursor(-1);
    },
    togglePlay: () => setPlaying((value) => !value),
  };
}
