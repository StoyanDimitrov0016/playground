import { useReactFlow, useViewportStore } from "@xyflow/react";
import { useEffect, useRef } from "react";

export interface UseFitOnChangeOptions {
  /** Changes when the trees change shape; the view re-fits only then. */
  shapeKey: string;
}

/**
 * Re-fits the canvas when the trees change shape or the canvas is resized. Every node carries
 * its own width and height, so there is nothing to wait for. Must run inside <ReactFlow>.
 */
export function useFitOnChange({ shapeKey }: UseFitOnChangeOptions): void {
  const { fitView } = useReactFlow();
  const width = useViewportStore((state) => state.width);
  const height = useViewportStore((state) => state.height);
  const fittedRef = useRef<string | null>(null);
  const signal = `${shapeKey}|${width}x${height}`;

  useEffect(() => {
    if (!width || !height || fittedRef.current === signal) {
      return;
    }

    // The first fit is instant; later ones glide so you can follow the change.
    const duration = !fittedRef.current ? 0 : 300;

    fittedRef.current = signal;
    void fitView({ padding: 0.15, maxZoom: 1, duration });
  }, [width, height, signal, fitView]);
}
