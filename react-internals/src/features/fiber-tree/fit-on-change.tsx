import { useFitOnChange } from "./use-fit-on-change";

export interface FitOnChangeProps {
  shapeKey: string;
}

/** Renders nothing: it lives inside <ReactFlow> so it can reach the canvas's own state. */
export function FitOnChange({ shapeKey }: FitOnChangeProps) {
  useFitOnChange({ shapeKey });

  return null;
}
