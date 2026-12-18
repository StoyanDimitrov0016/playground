import { PHASES, type PipelinePhase } from "~/content/phases";
import { cn } from "~/ui/cn";

export interface PhaseTrackProps {
  current: PipelinePhase | null;
  size?: "sm" | "lg";
  /** Mark phases before the current one as done. Off when the track is a picker. */
  progress?: boolean;
  onSelect?: (phase: PipelinePhase) => void;
}

function lineClass(hidden: boolean, lit: boolean): string {
  if (hidden) {
    return "bg-transparent";
  }

  return lit ? "bg-ink/50" : "bg-line";
}

/** The six phases as stations on one line. The current one is lit; earlier ones are done. */
export function PhaseTrack({ current, size = "sm", progress = true, onSelect }: PhaseTrackProps) {
  const currentIndex = PHASES.findIndex((phase) => phase.id === current);
  const large = size === "lg";

  return (
    <ol className="flex w-full items-start">
      {PHASES.map((phase, index) => {
        const isCurrent = index === currentIndex;
        const isDone = progress && currentIndex > index;
        const Station = onSelect ? "button" : "div";

        return (
          <li key={phase.id} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span className={cn("h-px flex-1", lineClass(index === 0, isDone || isCurrent))} />
              <Station
                {...(onSelect
                  ? { type: "button" as const, onClick: () => onSelect(phase.id) }
                  : {})}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "grid shrink-0 place-items-center rounded-full border font-mono transition-all",
                  large ? "size-11 text-sm" : "size-7 text-[11px]",
                  isCurrent && "border-ink bg-ink text-surface scale-110",
                  isDone && "border-ink/50 text-ink",
                  !isCurrent && !isDone && "border-line text-faint",
                  onSelect && !isCurrent && "hover:border-ink/60 hover:text-ink cursor-pointer",
                )}
              >
                {index + 1}
              </Station>
              <span className={cn("h-px flex-1", lineClass(index === PHASES.length - 1, isDone))} />
            </div>
            <span
              className={cn(
                "mt-1.5 text-center whitespace-nowrap",
                large ? "text-sm" : "text-[11px]",
                isCurrent ? "text-ink font-medium" : "text-faint",
                // Six small labels do not fit a phone: there, only the current one is shown.
                !large && !isCurrent && "invisible sm:visible",
              )}
            >
              {phase.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
