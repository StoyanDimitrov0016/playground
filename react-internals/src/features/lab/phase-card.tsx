import { PACKAGES } from "~/content/packages";
import { cn } from "~/ui/cn";

import type { LabSession } from "./lab-session";
import { getStageStory } from "./stage-story";
import { useLabState, useLabSteps } from "./use-lab-state";

export interface PhaseCardProps {
  session: LabSession;
}

/** What the current phase is, in one sentence, and what mattered in it so far. */
export function PhaseCard({ session }: PhaseCardProps) {
  const steps = useLabSteps({ session });
  const cursor = useLabState({ session, select: (state) => state.cursor });
  const story = getStageStory(steps, cursor);

  if (!story.phase) {
    return (
      <section className="border-line bg-panel rounded-xl border p-5">
        <h2 className="text-ink text-xl font-semibold">React is idle</h2>
        <p className="text-muted mt-1.5">
          Nothing is scheduled. Use your app below to start an update.
        </p>
      </section>
    );
  }

  return (
    <section className="border-line bg-panel rounded-xl border p-5">
      <h2 className="text-ink text-xl font-semibold">{story.phase.label}</h2>
      <p className="text-muted mt-1.5">{story.phase.plain}</p>
      <ol className="border-line mt-4 flex flex-col gap-0.5 border-t pt-3">
        {story.moments.map((moment) => (
          <li key={moment.index}>
            <button
              type="button"
              onClick={() => session.seek(moment.index)}
              className={cn(
                "hover:bg-panel-2 flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                moment.index === cursor ? "text-ink" : "text-muted",
              )}
            >
              <span
                className={cn("size-2 shrink-0 rounded-full", PACKAGES[moment.pkg].dot)}
                title={PACKAGES[moment.pkg].label}
              />
              {moment.title}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
