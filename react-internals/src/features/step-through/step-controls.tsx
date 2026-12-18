import { StepBack, StepForward } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "~/ui/button";
import { CodeBlock } from "~/ui/code-block";
import { ResetButton } from "~/ui/reset-button";

export interface StepControlsProps {
  /** -1 before the first step. */
  cursor: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  /** Extra controls placed before the step counter, such as a scenario picker. */
  children?: ReactNode;
}

/** Back, Step and Reset for the step-through figures, with a "step n of m" counter. */
export function StepControls({
  cursor,
  total,
  onPrev,
  onNext,
  onReset,
  children = null,
}: StepControlsProps) {
  const atStart = cursor < 0;
  const atEnd = cursor >= total - 1;

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button size="xs" variant="default" onClick={onNext} disabled={atEnd}>
        Step <StepForward className="size-3" />
      </Button>
      <Button size="xs" variant="ghost" onClick={onPrev} disabled={atStart}>
        <StepBack className="size-3" /> Back
      </Button>
      <ResetButton onClick={onReset} disabled={atStart} />
      {children}
      <span className="text-faint ml-auto font-mono text-xs">
        {atStart ? "not started" : `step ${cursor + 1} of ${total}`}
      </span>
    </div>
  );
}

export interface StepCaptionProps {
  title: string;
  text: string;
}

/** The caption under a step-through figure: what happened in this step, in one or two lines. */
export function StepCaption({ title, text }: StepCaptionProps) {
  return (
    <figcaption className="flex min-h-16 flex-col gap-0.5">
      <p className="text-ink font-mono text-sm">{title}</p>
      <p className="text-muted-foreground text-sm">{text}</p>
    </figcaption>
  );
}

export interface StepCodeProps {
  /** The lines React runs in this step; null when it runs nothing worth showing. */
  code: string | null;
}

/** The few lines of React's code that run in the current step. */
export function StepCode({ code }: StepCodeProps) {
  return <CodeBlock code={code ?? "// press Step to begin"} className="min-h-24" />;
}
