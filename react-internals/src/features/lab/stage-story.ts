import type { Phase, Step, StepTone } from "~/engine";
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

const MAX_MOMENTS = 6;

export interface Moment {
  step: Step;
  /** Identical moments in a row are shown once, with how many there were. */
  count: number;
}

export interface StageStory {
  /** The phase the cursor is in, or null while React is idle. */
  phase: PhaseMeta | null;
  /** The steps worth reading in this phase of the current update, up to the cursor. */
  moments: Moment[];
  /** How many earlier moments were left out to keep the list short. */
  hiddenCount: number;
}

/**
 * Reduces a long list of internal steps to "where are we, and what mattered here".
 * One update can visit a phase several times (three setState calls are three triggers), so
 * moments are collected from the whole update, back to the last time React was idle.
 */
export function getStageStory(
  steps: readonly Step[],
  cursor: number,
  stage: Phase | null,
): StageStory {
  const current = steps[cursor] ?? null;
  const phase = stage ?? current?.phase ?? null;

  if (!current || !phase || phase === "idle") {
    return { phase: null, moments: [], hiddenCount: 0 };
  }

  const notable: Step[] = [];

  for (let index = cursor; index >= 0; index -= 1) {
    const step = steps[index];

    if (!step || step.phase === "idle") {
      break;
    }

    if (step.phase === phase && NOTABLE.has(step.tone)) {
      notable.unshift(step);
    }
  }

  if (notable.length === 0) {
    return { phase: findPhase(phase), moments: [{ step: current, count: 1 }], hiddenCount: 0 };
  }

  const moments = groupRepeats(notable);

  return {
    phase: findPhase(phase),
    moments: moments.slice(-MAX_MOMENTS),
    hiddenCount: Math.max(0, moments.length - MAX_MOMENTS),
  };
}

function groupRepeats(steps: readonly Step[]): Moment[] {
  const moments: Moment[] = [];

  for (const step of steps) {
    const last = moments.at(-1);

    if (last && last.step.title === step.title) {
      last.count += 1;
    } else {
      moments.push({ step, count: 1 });
    }
  }

  return moments;
}
