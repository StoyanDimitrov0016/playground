import { useEffect, useRef, useState, type RefObject } from "react";

import { createLabSession, type LabSession } from "./lab-session";

export interface UseLabSessionOptions {
  source: string;
}

export interface UseLabSessionResult {
  session: LabSession;
  containerRef: RefObject<HTMLDivElement | null>;
}

/** Creates one lab session per mount and (re)loads it whenever the source changes. */
export function useLabSession({ source }: UseLabSessionOptions): UseLabSessionResult {
  const [session] = useState(createLabSession);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    session.load(source, container);
  }, [session, source]);

  useEffect(() => {
    return () => {
      session.dispose();
    };
  }, [session]);

  return { session, containerRef };
}
