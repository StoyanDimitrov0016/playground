import type { PackageName } from "~/engine";

export interface PackageMeta {
  name: PackageName;
  label: string;
  role: string;
  summary: string;
  /** Tailwind classes, spelled out so the compiler can see them. */
  text: string;
  bg: string;
  border: string;
  dot: string;
}

export const PACKAGES: Record<PackageName, PackageMeta> = {
  react: {
    name: "react",
    label: "react",
    role: "Core API",
    summary:
      "What you import. `jsx()`/`createElement()` build plain element objects, and hooks are thin forwarders to `ReactSharedInternals.H`, the dispatcher the reconciler installs.",
    text: "text-pkg-react",
    bg: "bg-pkg-react/10",
    border: "border-pkg-react/40",
    dot: "bg-pkg-react",
  },
  scheduler: {
    name: "scheduler",
    label: "scheduler",
    role: "Cooperative task queue",
    summary:
      "A priority queue of callbacks, drained in MessageChannel macrotasks with a ~5ms budget (`shouldYield`). React uses it for non-sync renders and passive effects.",
    text: "text-pkg-scheduler",
    bg: "bg-pkg-scheduler/10",
    border: "border-pkg-scheduler/40",
    dot: "bg-pkg-scheduler",
  },
  "react-reconciler": {
    name: "react-reconciler",
    label: "react-reconciler",
    role: "The engine",
    summary:
      "Fibers, lanes, hooks, the work loop, diffing, and commit ordering. Host-agnostic: it only talks to the platform through the host config.",
    text: "text-pkg-reconciler",
    bg: "bg-pkg-reconciler/10",
    border: "border-pkg-reconciler/40",
    dot: "bg-pkg-reconciler",
  },
  "react-dom": {
    name: "react-dom",
    label: "react-dom",
    role: "Host adapter",
    summary:
      "`createRoot`, the delegated event system, event priorities, and the host config: `createInstance`, `appendChild`, `commitUpdate`, `removeChild`…",
    text: "text-pkg-dom",
    bg: "bg-pkg-dom/10",
    border: "border-pkg-dom/40",
    dot: "bg-pkg-dom",
  },
  browser: {
    name: "browser",
    label: "browser",
    role: "Event loop & paint",
    summary:
      "Not React: the event loop running tasks and microtasks, your own code (handlers, timers, logs), and the rendering opportunity where the user finally sees pixels.",
    text: "text-pkg-browser",
    bg: "bg-pkg-browser/10",
    border: "border-pkg-browser/40",
    dot: "bg-pkg-browser",
  },
};

export const PACKAGE_ORDER: PackageName[] = [
  "react",
  "react-dom",
  "scheduler",
  "react-reconciler",
  "browser",
];
