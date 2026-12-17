import type { Step } from "~/engine";
import { useStore } from "~/lib/store";

import type { LabSession, LabState } from "./lab-session";

export interface UseLabStateOptions<S> {
  session: LabSession;
  select: (state: LabState) => S;
}

export function useLabState<S>({ session, select }: UseLabStateOptions<S>): S {
  return useStore({ store: session.store, select });
}

export interface UseCurrentStepOptions {
  session: LabSession;
}

/** The step under the playback cursor. Steps are immutable, so the object is stable. */
export function useCurrentStep({ session }: UseCurrentStepOptions): Step | null {
  const cursor = useLabState({ session, select: (state) => state.cursor });
  const version = useLabState({ session, select: (state) => state.version });

  return version >= 0 ? session.getStep(cursor) : null;
}

export interface UseLabStepsOptions {
  session: LabSession;
}

/** An immutable copy of the step log, replaced whenever it grows. */
export function useLabSteps({ session }: UseLabStepsOptions): readonly Step[] {
  return useLabState({ session, select: (state) => state.steps });
}
