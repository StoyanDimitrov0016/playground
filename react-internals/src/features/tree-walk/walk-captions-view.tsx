import { cn } from "~/ui/cn";

import { describeNextMove, describeStep } from "./walk-captions";
import { fiberById, type WalkStep } from "./walk-steps";

export interface WalkCaptionsProps {
  steps: WalkStep[];
  cursor: number;
}

const INTRO = {
  title: "Press Step or Play",
  text: "The walk begins each fiber on the way down and completes it on the way back up.",
  next: "start → HostRoot",
};

/**
 * One caption per step, all stacked in the same grid cell with only the current one visible.
 * The box is as tall as the longest caption, so the figure never jumps while you step.
 */
export function WalkCaptions({ steps, cursor }: WalkCaptionsProps) {
  const captions = [
    INTRO,
    ...steps.map((step, index) => ({
      title: `${step.kind} ${fiberById(step.id).label}`,
      text: describeStep(step),
      next: describeNextMove(steps[index + 1] ?? null) ?? "the walk is over",
    })),
  ];

  return (
    <figcaption className="grid">
      {captions.map((caption, index) => {
        const visible = index === cursor + 1;

        return (
          <div
            key={index === 0 ? "intro" : `${steps[index - 1]?.kind}-${steps[index - 1]?.id}`}
            aria-hidden={!visible}
            className={cn("col-start-1 row-start-1 flex flex-col gap-0.5", !visible && "invisible")}
          >
            <p className="text-ink font-mono text-sm">{caption.title}</p>
            <p className="text-muted-foreground text-sm">{caption.text}</p>
            <p className="text-faint font-mono text-xs">next: {caption.next}</p>
          </div>
        );
      })}
    </figcaption>
  );
}
