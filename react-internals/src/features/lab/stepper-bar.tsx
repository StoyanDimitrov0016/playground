import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

import { PhaseTrack } from "~/features/phases/phase-track";
import { Button } from "~/ui/button";
import { cn } from "~/ui/cn";

import type { LabSession } from "./lab-session";
import { getStageStory } from "./stage-story";
import { useLabState, useLabSteps } from "./use-lab-state";

export interface StepperBarProps {
  session: LabSession;
}

/** Where React is in its cycle, and the buttons that move it. */
export function StepperBar({ session }: StepperBarProps) {
  const steps = useLabSteps({ session });
  const cursor = useLabState({ session, select: (state) => state.cursor });
  const playing = useLabState({ session, select: (state) => state.playing });
  const pendingWork = useLabState({ session, select: (state) => state.pendingWork });
  const stage = useLabState({ session, select: (state) => state.stage });
  const story = getStageStory(steps, cursor, stage);
  const atEnd = cursor >= steps.length - 1 && !pendingWork;

  return (
    <nav
      aria-label="Phases"
      className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:gap-6 sm:px-5"
    >
      <div className="min-w-0 sm:flex-1">
        <PhaseTrack current={story.phase?.id ?? null} />
      </div>
      <div className="flex items-center justify-end gap-1">
        <Button
          size="xs"
          variant="ghost"
          onClick={session.prevStage}
          disabled={cursor <= 0}
          aria-label="Previous phase"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          size="xs"
          variant="default"
          onClick={session.nextStage}
          disabled={atEnd}
          className={cn("px-4 py-1.5 text-sm", !atEnd && !playing && "animate-pulse")}
        >
          Next <ChevronRight className="size-4" />
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={session.togglePlay}
          disabled={atEnd && !playing}
          aria-label={playing ? "Pause" : "Play every step"}
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </Button>
      </div>
    </nav>
  );
}
