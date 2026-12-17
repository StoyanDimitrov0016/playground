import type { Edge, ReactFlowInstance } from "@xyflow/react";
import { useEffect, useRef } from "react";

import type { GraphNode } from "./build-fiber-graph";

type CanvasInstance = ReactFlowInstance<GraphNode, Edge>;

const MEASURE_DELAY_MS = 80;

export interface UseFitOnNewTreeOptions {
  /** Changes when a tree appears or is replaced; the view re-fits only then. */
  signal: string;
}

export interface FitOnNewTree {
  onInit: (instance: CanvasInstance) => void;
}

/**
 * Re-centers the canvas when the trees themselves change (first render, first update), but
 * never while the user is just stepping through a render and the trees grow node by node.
 */
export function useFitOnNewTree({ signal }: UseFitOnNewTreeOptions): FitOnNewTree {
  const instanceRef = useRef<CanvasInstance | null>(null);
  const fittedSignalRef = useRef<string | null>(null);

  // Runs after every render, but only acts when the signal really changed.
  useEffect(() => {
    const instance = instanceRef.current;

    if (!instance || fittedSignalRef.current === signal) {
      return;
    }

    fittedSignalRef.current = signal;
    // React Flow measures new nodes with a ResizeObserver, which reports after the next frame.
    // Fitting before that would use the old sizes.
    setTimeout(() => {
      void instance.fitView({ padding: 0.15, maxZoom: 1, duration: 300 });
    }, MEASURE_DELAY_MS);
  });

  return {
    onInit: (instance) => {
      instanceRef.current = instance;
    },
  };
}
