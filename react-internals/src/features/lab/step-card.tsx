import type { Step, StepTone } from "~/engine";
import { cn } from "~/ui/cn";
import { Markdown } from "~/ui/markdown";
import { PackageBadge } from "~/ui/package-badge";

const TONE_LABELS: Partial<Record<StepTone, string>> = {
  dom: "touches the DOM",
  effect: "effect",
  bailout: "skipped work",
  batch: "batching",
  swap: "tree swap",
  paint: "pixels",
  user: "your code",
  error: "error",
};

export interface StepCardProps {
  step: Step | null;
  total: number;
}

export function StepCard({ step, total }: StepCardProps) {
  if (!step) {
    return (
      <div className="border-line bg-panel text-faint rounded-xl border p-4 text-sm">
        Loading the engine…
      </div>
    );
  }

  const tone = TONE_LABELS[step.tone] ?? null;

  return (
    <article
      className={cn(
        "rounded-xl border bg-panel p-4",
        step.tone === "error" ? "border-red-500/60" : "border-line",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <PackageBadge pkg={step.pkg} size="md" />
        <code className="text-ink font-mono">{step.fn}</code>
        {tone ? (
          <span
            className={cn(
              "rounded-full border px-2 py-px text-[11px]",
              step.tone === "error"
                ? "border-red-500/60 text-red-300"
                : "border-line text-muted-foreground",
            )}
          >
            {tone}
          </span>
        ) : null}
        <span className="text-faint ml-auto font-mono">
          step {step.index + 1} / {total}
        </span>
      </div>
      <h2 className="text-ink mt-3 text-lg/snug font-medium">{step.title}</h2>
      {step.detail ? <Markdown source={step.detail} className="mt-2" /> : null}
    </article>
  );
}
