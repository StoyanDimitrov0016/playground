import { useEffect, useLayoutEffect } from "react";

import type { LifecyclePhase } from "./lifecycle-log";

export interface LoggedFunctionChildProps {
  label: string;
  log: (who: string, what: string, phase: LifecyclePhase) => void;
}

const WHO = "FunctionChild";

/**
 * The same moments with hooks. Logs only from effects, so render stays pure. Each cleanup
 * logs the label it closed over, to show that it belongs to the previous render.
 */
export function LoggedFunctionChild({ label, log }: LoggedFunctionChildProps) {
  useLayoutEffect(() => {
    log(WHO, `useLayoutEffect, sees "${label}"`, "commit");

    return () => {
      log(WHO, `useLayoutEffect cleanup, from "${label}"`, "commit");
    };
  }, [label, log]);

  useEffect(() => {
    log(WHO, `useEffect, sees "${label}"`, "passive");

    return () => {
      log(WHO, `useEffect cleanup, from "${label}"`, "passive");
    };
  }, [label, log]);

  return <p className="text-ink text-sm">FunctionChild says: {label}</p>;
}
