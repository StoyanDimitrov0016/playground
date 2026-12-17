import type { HookSnapshot } from "~/engine";

/** A hand-written snapshot: a Counter after `setCount(c => c + 1)` was called twice. */
export const SAMPLE_HOOKS: HookSnapshot[] = [
  {
    index: 0,
    kind: "useState",
    memoizedState: "0",
    baseState: "0",
    hasQueue: true,
    pending: [
      { id: 1, lane: 2, action: "c => c + 1", eagerState: "1" },
      { id: 2, lane: 2, action: "c => c + 1", eagerState: null },
    ],
    baseQueue: [],
  },
  {
    index: 1,
    kind: "useRef",
    memoizedState: "{ current: <input> }",
    baseState: "null",
    hasQueue: false,
    pending: [],
    baseQueue: [],
  },
  {
    index: 2,
    kind: "useEffect",
    memoizedState: "Effect { deps: [0] }",
    baseState: "null",
    hasQueue: false,
    pending: [],
    baseQueue: [],
  },
];
