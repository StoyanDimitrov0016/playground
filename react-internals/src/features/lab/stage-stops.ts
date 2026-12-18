import type { Phase, Step } from "~/engine";

export interface StageStop {
  /** The step the cursor rests on: the last step of this phase. */
  index: number;
  /** The phase this stop explains. Can differ from the step's own phase (see below). */
  phase: Phase;
}

const OPENING: ReadonlySet<Phase> = new Set(["trigger", "schedule"]);

/**
 * Where "Next" stops: once at the end of each phase.
 *
 * Every setState call does a little Trigger work and then a little Schedule work, so before a
 * render the two phases alternate (T S T S T). Read as-is, the stepper would bounce between
 * them. Instead, that whole opening becomes two stops: Trigger ends at its last step, and
 * Schedule ends at the last step before Render (never earlier than the Trigger stop).
 *
 * The last stop is only returned when the steps after it are known: pass `complete` once the
 * engine has nothing left to do.
 */
export function getStageStops(steps: readonly Step[], complete: boolean): StageStop[] {
  const stops: StageStop[] = [];
  let index = 0;

  while (index < steps.length) {
    const first = steps[index];

    if (!first) {
      break;
    }

    const opening = OPENING.has(first.phase);
    let end = index;

    while (end + 1 < steps.length && sameRun(steps[end + 1], first.phase, opening)) {
      end += 1;
    }

    // A run that reaches the end of what has been generated so far may still grow.
    if (end === steps.length - 1 && !complete) {
      break;
    }

    if (opening) {
      const lastTrigger = findLast(steps, index, end, "trigger");
      const lastSchedule = findLast(steps, index, end, "schedule");

      if (lastTrigger !== null) {
        stops.push({ index: lastTrigger, phase: "trigger" });
      }

      if (lastSchedule !== null) {
        stops.push({ index: Math.max(end, lastTrigger ?? 0), phase: "schedule" });
      }
    } else {
      stops.push({ index: end, phase: first.phase });
    }

    index = end + 1;
  }

  return stops;
}

function sameRun(step: Step | undefined, phase: Phase, opening: boolean): boolean {
  if (!step) {
    return false;
  }

  return opening ? OPENING.has(step.phase) : step.phase === phase;
}

function findLast(steps: readonly Step[], from: number, to: number, phase: Phase): number | null {
  for (let index = to; index >= from; index -= 1) {
    if (steps[index]?.phase === phase) {
      return index;
    }
  }

  return null;
}
