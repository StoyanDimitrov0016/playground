import type { DispatcherName } from "~/engine/context";

export interface DispatcherInfo {
  /** Text color shared by every place that shows this dispatcher. */
  tone: string;
  /** What a hook call does while this dispatcher is installed. */
  hooks: string;
}

export const DISPATCHERS: Record<DispatcherName, DispatcherInfo> = {
  ContextOnlyDispatcher: {
    tone: "text-red-300",
    hooks: "No component is rendering: a hook call would throw.",
  },
  HooksDispatcherOnMount: {
    tone: "text-pkg-dom",
    hooks: "First render: each hook call appends a new hook object.",
  },
  HooksDispatcherOnUpdate: {
    tone: "text-pkg-reconciler",
    hooks: "Later render: each hook call takes the next object and applies its updates.",
  },
  HooksDispatcherOnRerender: {
    tone: "text-pkg-scheduler",
    hooks: "Re-run after a setState during render: hooks reuse this render's list.",
  },
};
