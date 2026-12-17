import { useEffect, useRef, type RefObject } from "react";

interface Measurable {
  getBoundingClientRect: () => DOMRect;
}

export interface UseNodeAnchorOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  nodeKey: string | null;
}

/**
 * A "virtual element" for a pop-up to point at: always the live position of one canvas node,
 * so the pop-up follows the node while the canvas is dragged or zoomed.
 */
export function useNodeAnchor({
  containerRef,
  nodeKey,
}: UseNodeAnchorOptions): RefObject<Measurable | null> {
  const keyRef = useRef<string | null>(nodeKey);
  const anchorRef = useRef<Measurable | null>({
    getBoundingClientRect: () => {
      const key = keyRef.current;
      const element = !key
        ? null
        : (containerRef.current?.querySelector(`.react-flow__node[data-id="${CSS.escape(key)}"]`) ??
          null);

      return element ? element.getBoundingClientRect() : new DOMRect();
    },
  });

  useEffect(() => {
    keyRef.current = nodeKey;
  }, [nodeKey]);

  return anchorRef;
}
