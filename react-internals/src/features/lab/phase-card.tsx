import { Link } from "@tanstack/react-router";

import { DISPATCHERS } from "~/content/dispatchers";
import { PACKAGES } from "~/content/packages";
import type { DispatcherName } from "~/engine/context";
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
  const stage = useLabState({ session, select: (state) => state.stage });
  const story = getStageStory(steps, cursor, stage);
  const dispatcher = steps[cursor]?.snapshot.dispatcher ?? "ContextOnlyDispatcher";

  if (!story.phase) {
    return (
      <section className="border-line bg-panel rounded-xl border p-5">
        <h2 className="text-ink text-xl font-semibold">React is idle</h2>
        <p className="text-muted-foreground mt-1.5">
          Nothing is scheduled. Use your app below to start an update.
        </p>
        <DispatcherLine dispatcher={dispatcher} />
      </section>
    );
  }

  return (
    <section className="border-line bg-panel rounded-xl border p-5">
      <h2 className="text-ink text-xl font-semibold">{story.phase.label}</h2>
      <p className="text-muted-foreground mt-1.5">{story.phase.plain}</p>
      <DispatcherLine dispatcher={dispatcher} />
      {story.hiddenCount > 0 ? (
        <p className="text-faint mt-3 text-xs">
          {story.hiddenCount} earlier {story.hiddenCount === 1 ? "moment" : "moments"} in “Every
          step” below
        </p>
      ) : null}
      <ol className="border-line mt-4 flex flex-col gap-0.5 border-t pt-3">
        {story.moments.map(({ step: moment, count }) => (
          <li key={moment.index}>
            <button
              type="button"
              onClick={() => session.seek(moment.index)}
              className={cn(
                "hover:bg-panel-2 flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                moment.index === cursor ? "text-ink" : "text-muted-foreground",
              )}
            >
              <span
                className={cn("size-2 shrink-0 rounded-full", PACKAGES[moment.pkg].dot)}
                title={PACKAGES[moment.pkg].label}
              />
              <span className="min-w-0 flex-1">{moment.title}</span>
              {count > 1 ? <span className="text-faint font-mono text-xs">×{count}</span> : null}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

interface DispatcherLineProps {
  dispatcher: DispatcherName;
}

/** Which hook implementation is plugged in right now, in the colors of the Dispatcher chapter. */
function DispatcherLine({ dispatcher }: DispatcherLineProps) {
  const info = DISPATCHERS[dispatcher];

  return (
    <div className="border-line bg-surface mt-4 flex flex-col gap-1 rounded-lg border px-3 py-2">
      <p className="flex flex-wrap items-baseline gap-x-2 font-mono text-xs">
        <Link
          to="/dispatcher"
          className="text-faint hover:text-ink underline-offset-2 hover:underline"
        >
          ReactSharedInternals.H
        </Link>
        <span className={cn("font-medium", info.tone)}>{dispatcher}</span>
      </p>
      <p className="text-muted-foreground min-h-10 text-xs">{info.hooks}</p>
    </div>
  );
}
