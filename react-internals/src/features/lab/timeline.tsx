import { PACKAGES } from "~/content/packages";
import type { Step } from "~/engine";
import { cn } from "~/ui/cn";

export interface TimelineProps {
  steps: readonly Step[];
  cursor: number;
  onSeek: (index: number) => void;
}

/** One sliver per step, colored by package, under a native range input for scrubbing. */
export function Timeline({ steps, cursor, onSeek }: TimelineProps) {
  const last = Math.max(steps.length - 1, 0);
  const position = last === 0 ? 0 : (cursor / last) * 100;

  return (
    <div className="bg-panel-2 relative h-6 w-full overflow-hidden rounded-md">
      <div aria-hidden className="absolute inset-0 flex">
        {steps.map((step) => (
          <span
            key={step.index}
            className={cn(
              "h-full flex-1",
              PACKAGES[step.pkg].dot,
              step.index > cursor ? "opacity-20" : "opacity-60",
              step.phase === "paint" && "opacity-100",
            )}
          />
        ))}
      </div>
      <span
        aria-hidden
        className="bg-ink pointer-events-none absolute inset-y-0 w-0.5"
        style={{ left: `${position}%` }}
      />
      <input
        type="range"
        aria-label="Step timeline"
        min={0}
        max={last}
        value={Math.max(cursor, 0)}
        onChange={(event) => onSeek(Number(event.target.value))}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
