import type { Step, StepTone } from "~/engine";
import { findPhase, type PhaseMeta } from "~/content/phases";

const NOTABLE: ReadonlySet<StepTone> = new Set([
  "user",
  "batch",
  "bailout",
  "dom",
  "swap",
  "effect",
  "paint",
  "error",
]);

const MAX_MOMENTS = 5;

export interface StageStory {
  /** The phase the cursor is in, or null while React is idle. */
  phase: PhaseMeta | null;
  /** The steps worth reading in this phase of the current update, up to the cursor. */
  moments: Step[];
}

/**
 * Reduces a long list of internal steps to "where are we, and what mattered here".
 * One update can visit a phase several times (three setState calls are three triggers), so
 * moments are collected from the whole update, back to the last time React was idle.
 */
export function getStageStory(steps: readonly Step[], cursor: number): StageStory {
  const current = steps[cursor] ?? null;

  if (!current || current.phase === "idle") {
    return { phase: null, moments: [] };
  }

  const moments: Step[] = [];

  for (let index = cursor; index >= 0; index -= 1) {
    const step = steps[index];

    if (!step || step.phase === "idle") {
      break;
    }

    if (step.phase === current.phase && NOTABLE.has(step.tone)) {
      moments.unshift(step);
    }
  }

  return {
    phase: findPhase(current.phase),
    moments: moments.length > 0 ? moments.slice(-MAX_MOMENTS) : [current],
  };
}
