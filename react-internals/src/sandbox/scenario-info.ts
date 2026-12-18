// What the scenario picker, the Lab's loading skeleton and the route's search check need.
// Kept apart from the scenarios' source code, which only the Lab itself loads.

export const SCENARIO_INFO = [
  {
    id: "batching",
    title: "Batching & effects",
    teaches: "Three setState calls become one render. Layout vs passive effects and cleanups.",
    tryThis: "Click “Add twice” in your app, then press Next.",
  },
  {
    id: "bailout",
    title: "Bailouts",
    teaches: "Eager bailout in setState, render-then-bailout, and skipped subtrees.",
    tryThis: 'Click “Set "a" (same)” and press Next. Then click “Set "b"” twice.',
  },
  {
    id: "lanes",
    title: "Lanes & priority",
    teaches:
      "SyncLane (click) vs DefaultLane (timer). Lower-priority updates get skipped and rebased.",
    tryThis: "Open the Code tab: the comment at the top has three steps.",
  },
  {
    id: "keys",
    title: "Keys & reconciliation",
    teaches: "Reuse, Placement (moves), and ChildDeletion while diffing a keyed list.",
    tryThis: "Click “Reverse”, then press Next and watch which boxes move.",
  },
  {
    id: "conditional-hook",
    title: "Breaking hook order",
    teaches: "Why hooks are matched by call order, and what a conditional hook does to the list.",
    tryThis: "Click the button and press Next until React complains.",
  },
  {
    id: "render-phase-update",
    title: "setState during render",
    teaches: "A component updates its own state while rendering: HooksDispatcherOnRerender.",
    tryThis: "Click “Up”, then press Next and watch the dispatcher change.",
  },
  {
    id: "lifecycle",
    title: "Mount & unmount",
    teaches: "Deletion, layout cleanups in mutation, passive cleanups later.",
    tryThis: "Click “Toggle clock”, then press Next to see the cleanups.",
  },
] as const;

export type ScenarioId = (typeof SCENARIO_INFO)[number]["id"];

export interface ScenarioInfo {
  id: ScenarioId;
  title: string;
  teaches: string;
  tryThis: string;
}

export const DEFAULT_SCENARIO_ID: ScenarioId = "batching";
