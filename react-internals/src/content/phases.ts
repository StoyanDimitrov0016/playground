import type { PackageName, Phase } from "~/engine";

export type PipelinePhase = Exclude<Phase, "idle">;

export interface PhaseFunction {
  pkg: PackageName;
  fn: string;
}

export interface PhaseMeta {
  id: PipelinePhase;
  label: string;
  question: string;
  /** One sentence for someone who has never opened React's source. */
  plain: string;
  summary: string;
  subphases: string[];
  functions: PhaseFunction[];
}

export const PHASES: PhaseMeta[] = [
  {
    id: "trigger",
    plain: "Something asked for new UI. React writes the request down. Nothing changes yet.",
    label: "Trigger",
    question: "Something asks for new UI",
    summary:
      "`root.render()` or a `setState` call. React picks a lane (priority) and parks an update. Nothing renders yet.",
    subphases: [],
    functions: [
      { pkg: "react", fn: "jsx / createElement" },
      { pkg: "react-dom", fn: "dispatchDiscreteEvent" },
      { pkg: "react-reconciler", fn: "dispatchSetState" },
      { pkg: "react-reconciler", fn: "requestUpdateLane" },
      { pkg: "react-reconciler", fn: "enqueueConcurrentHookUpdate" },
      { pkg: "browser", fn: "your event handler" },
    ],
  },
  {
    id: "schedule",
    plain: "React decides when to do the work. Requests that arrive together share one render.",
    label: "Schedule",
    question: "When should it render?",
    summary:
      "The root is marked, and a microtask is queued once per batch. Sync lanes render in that microtask; others become a Scheduler task.",
    subphases: [],
    functions: [
      { pkg: "react-reconciler", fn: "scheduleUpdateOnFiber" },
      { pkg: "react-reconciler", fn: "ensureRootIsScheduled" },
      { pkg: "react-reconciler", fn: "processRootScheduleInMicrotask" },
      { pkg: "scheduler", fn: "unstable_scheduleCallback" },
      { pkg: "browser", fn: "microtask / macrotask" },
    ],
  },
  {
    id: "render",
    plain: "React calls your components and builds a draft of the new UI. The screen is untouched.",
    label: "Render",
    question: "What should the UI be?",
    summary:
      "Build the work-in-progress tree one fiber at a time: call components, run hooks, diff children (beginWork), then prepare DOM off-screen and bubble flags (completeWork). Pure, and can be thrown away.",
    subphases: ["beginWork", "completeWork"],
    functions: [
      { pkg: "react-reconciler", fn: "prepareFreshStack" },
      { pkg: "react-reconciler", fn: "beginWork" },
      { pkg: "react-reconciler", fn: "renderWithHooks" },
      { pkg: "react", fn: "useState → dispatcher" },
      { pkg: "react-reconciler", fn: "reconcileChildFibers" },
      { pkg: "react-reconciler", fn: "completeWork" },
      { pkg: "react-dom", fn: "createInstance" },
    ],
  },
  {
    id: "commit",
    plain: "React copies the draft onto the real page in one go, then runs layout effects.",
    label: "Commit",
    question: "Apply it, all at once",
    summary:
      "Synchronous and uninterruptible. Mutate the DOM, swap `root.current`, then run layout effects, all before the browser can paint.",
    subphases: ["before mutation", "mutation", "layout"],
    functions: [
      { pkg: "react-reconciler", fn: "commitRoot" },
      { pkg: "react-reconciler", fn: "commitMutationEffects" },
      { pkg: "react-dom", fn: "commitUpdate / appendChild" },
      { pkg: "react-reconciler", fn: "root.current = finishedWork" },
      { pkg: "react-reconciler", fn: "commitLayoutEffects" },
    ],
  },
  {
    id: "paint",
    plain: "The browser draws the new pixels. React is not involved.",
    label: "Paint",
    question: "The user sees it",
    summary:
      "Not React. When the task and microtask queues are empty, the browser recalculates style and layout and paints the new DOM.",
    subphases: [],
    functions: [{ pkg: "browser", fn: "rendering opportunity" }],
  },
  {
    id: "passive",
    plain:
      "React runs your useEffect code: old cleanups first, then new effects. Usually after Paint, but right away after a click.",
    label: "Passive effects",
    question: "Sync with the outside world",
    summary:
      "`useEffect` cleanups, then setups. Usually in a Scheduler task after paint; right away for discrete events like clicks.",
    subphases: [],
    functions: [
      { pkg: "react-reconciler", fn: "flushPassiveEffects" },
      { pkg: "react-reconciler", fn: "commitPassiveUnmountEffects" },
      { pkg: "react-reconciler", fn: "commitPassiveMountEffects" },
      { pkg: "scheduler", fn: "scheduleCallback(Normal)" },
    ],
  },
];

export function findPhase(id: Phase): PhaseMeta | null {
  return PHASES.find((phase) => phase.id === id) ?? null;
}
