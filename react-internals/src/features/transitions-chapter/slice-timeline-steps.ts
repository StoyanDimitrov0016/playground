/** The main thread during a transition render, as segments on a time axis, step by step. */

export type SegmentKind = "event" | "sync" | "slice" | "browser" | "discarded";

export interface Segment {
  kind: SegmentKind;
  start: number;
  end: number;
  label: string;
}

export type TimelineScenario = "alone" | "interrupted";

export interface TimelineStep {
  /** Segments that end at or before this time are drawn. */
  upTo: number;
  title: string;
  text: string;
  code: string;
  pendingLanes: string;
  /** List items finished in the work-in-progress draft. */
  draft: number;
  /** Items of an earlier draft that were thrown away. */
  discarded: number;
  input: string;
  list: string;
}

export const LIST_ITEMS = 15;

const KEY_A = `// keydown → input event, priority 2
setText("a"); // SyncLane
startTransition(() => {
  setQuery("a"); // a transition lane (256)
});
// root.pendingLanes = SyncLane | TransitionLane1`;

const SYNC_A = `// microtask: getNextLanes(root) → SyncLane, the most urgent
performWorkOnRoot(root, SyncLane); // renderRootSync: no yielding
// only the input changes; the list's query is unchanged, memo skips it
commitRoot(root); // the letter is in the DOM`;

const sliceCode = (
  from: number,
  to: number,
  done: boolean,
) => `// a Scheduler task: getNextLanes(root) → TransitionLane1
// renderRootConcurrent → workLoopConcurrentByScheduler
while (workInProgress !== null && !shouldYield()) {
  performUnitOfWork(workInProgress); // items ${from}–${to}
}
${done ? "// workInProgress is null: the draft is complete\ncommitRoot(root); // the new list is in the DOM" : "// 5 ms used up: shouldYield() → true. workInProgress stays where it is,\n// and React asks the Scheduler for another task to continue later."}`;

const KEY_B = `// keydown in the gap between two slices
setText("ab"); // SyncLane
startTransition(() => {
  setQuery("ab"); // transition lane
});
// root.pendingLanes = SyncLane | TransitionLane1`;

const RESTART = `// microtask: getNextLanes(root) → SyncLane
performWorkOnRoot(root, SyncLane);
// renderRootSync: the draft in progress was built for TransitionLane1
if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) {
  prepareFreshStack(root, lanes); // throw the draft away, start from the root
}
commitRoot(root); // "ab" is in the input`;

const RERUN = `// a Scheduler task: the transition lane is still pending
// prepareFreshStack again: a new draft, from the root,
// with both queued setQuery updates applied: query = "ab"
while (workInProgress !== null && !shouldYield()) {
  performUnitOfWork(workInProgress);
}
// ...three more slices, then commitRoot(root)`;

export const SEGMENTS: Record<TimelineScenario, Segment[]> = {
  alone: [
    { kind: "event", start: 0, end: 1, label: "key a" },
    { kind: "sync", start: 1, end: 2.5, label: "sync" },
    { kind: "browser", start: 2.5, end: 4, label: "paint" },
    { kind: "slice", start: 4, end: 9, label: "1–4" },
    { kind: "browser", start: 9, end: 10, label: "" },
    { kind: "slice", start: 10, end: 15, label: "5–8" },
    { kind: "browser", start: 15, end: 16, label: "" },
    { kind: "slice", start: 16, end: 21, label: "9–12" },
    { kind: "browser", start: 21, end: 22, label: "" },
    { kind: "slice", start: 22, end: 26.5, label: "13–15" },
    { kind: "browser", start: 26.5, end: 28, label: "paint" },
  ],
  interrupted: [
    { kind: "event", start: 0, end: 1, label: "key a" },
    { kind: "sync", start: 1, end: 2.5, label: "sync" },
    { kind: "browser", start: 2.5, end: 4, label: "paint" },
    { kind: "discarded", start: 4, end: 9, label: "1–4" },
    { kind: "browser", start: 9, end: 10, label: "" },
    { kind: "discarded", start: 10, end: 15, label: "5–8" },
    { kind: "event", start: 15, end: 16, label: "key b" },
    { kind: "sync", start: 16, end: 17.5, label: "sync" },
    { kind: "browser", start: 17.5, end: 19, label: "paint" },
    { kind: "slice", start: 19, end: 24, label: "1–4" },
    { kind: "browser", start: 24, end: 25, label: "" },
    { kind: "slice", start: 25, end: 30, label: "5–8" },
    { kind: "browser", start: 30, end: 31, label: "" },
    { kind: "slice", start: 31, end: 36, label: "9–12" },
    { kind: "browser", start: 36, end: 37, label: "" },
    { kind: "slice", start: 37, end: 41.5, label: "13–15" },
    { kind: "browser", start: 41.5, end: 43, label: "paint" },
  ],
};

const FIRST_STEPS: TimelineStep[] = [
  {
    upTo: 1,
    title: "A key press makes two updates",
    text: "The handler calls setText outside the transition and setQuery inside it. Same event, two lanes: SyncLane for the text, a transition lane for the list.",
    code: KEY_A,
    pendingLanes: "SyncLane | TransitionLane1",
    draft: 0,
    discarded: 0,
    input: '""',
    list: '""',
  },
  {
    upTo: 2.5,
    title: "SyncLane first, in one go",
    text: "The microtask renders the most urgent lane only. The input updates; the list is skipped because its query has not changed yet. The letter is committed before the browser paints.",
    code: SYNC_A,
    pendingLanes: "TransitionLane1",
    draft: 0,
    discarded: 0,
    input: '"a"',
    list: '""',
  },
  {
    upTo: 9,
    title: "The transition starts, for 5 ms",
    text: "The browser paints the letter. Then a Scheduler task renders the transition lane with the loop that checks shouldYield after every fiber. After about 5 ms, four list items in, it stops.",
    code: sliceCode(1, 4, false),
    pendingLanes: "TransitionLane1",
    draft: 4,
    discarded: 0,
    input: '"a"',
    list: '""',
  },
  {
    upTo: 15,
    title: "The browser gets a turn, then the next slice",
    text: "Between slices the main thread is free: the browser can paint, run timers, deliver input. Then the next task picks up at the same fiber, workInProgress, and builds four more items.",
    code: sliceCode(5, 8, false),
    pendingLanes: "TransitionLane1",
    draft: 8,
    discarded: 0,
    input: '"a"',
    list: '""',
  },
];

export const TIMELINE_STEPS: Record<TimelineScenario, TimelineStep[]> = {
  alone: [
    ...FIRST_STEPS,
    {
      upTo: 21,
      title: "Another slice",
      text: "Nothing more urgent came in, so the draft keeps growing. Nothing of it is on screen yet: it lives in work-in-progress fibers.",
      code: sliceCode(9, 12, false),
      pendingLanes: "TransitionLane1",
      draft: 12,
      discarded: 0,
      input: '"a"',
      list: '""',
    },
    {
      upTo: 28,
      title: "The last slice completes, and commits",
      text: "The walk reaches the end, so the draft is complete. The commit is never sliced: the whole new list goes into the DOM at once, and the browser paints it.",
      code: sliceCode(13, 15, true),
      pendingLanes: "0",
      draft: LIST_ITEMS,
      discarded: 0,
      input: '"a"',
      list: '"a"',
    },
  ],
  interrupted: [
    ...FIRST_STEPS,
    {
      upTo: 16,
      title: "You type again, between two slices",
      text: "The gap lets the browser deliver your next key press. Its handler queues two more updates: SyncLane for the text, the transition lane for the list.",
      code: KEY_B,
      pendingLanes: "SyncLane | TransitionLane1",
      draft: 8,
      discarded: 0,
      input: '"a"',
      list: '""',
    },
    {
      upTo: 19,
      title: "SyncLane cuts in; the draft is thrown away",
      text: "The microtask renders SyncLane. The half-built draft was for the transition lane, so React drops it and starts a new draft from the root. The second letter is committed and painted at once.",
      code: RESTART,
      pendingLanes: "TransitionLane1",
      draft: 0,
      discarded: 8,
      input: '"ab"',
      list: '""',
    },
    {
      upTo: 43,
      title: "The transition starts over, with the latest query",
      text: 'A new transition render begins from the top, with both setQuery updates applied, so the list renders "ab" directly and never shows "a". The 8 items built before are gone; that time was wasted, but the typing never waited.',
      code: RERUN,
      pendingLanes: "0",
      draft: LIST_ITEMS,
      discarded: 0,
      input: '"ab"',
      list: '"ab"',
    },
  ],
};

export const TOTAL_TIME: Record<TimelineScenario, number> = { alone: 28, interrupted: 43 };
