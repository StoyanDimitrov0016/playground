import { CircleHelp } from "lucide-react";
import { useState } from "react";

import { nodeKey } from "~/features/fiber-tree/build-fiber-graph";
import { FiberCanvas } from "~/features/fiber-tree/fiber-canvas";
import { FiberInspector } from "~/features/inspector/fiber-inspector";
import { TourSpot } from "~/features/tour/tour-spot";
import { useTour } from "~/features/tour/use-tour";
import type { Scenario } from "~/sandbox/scenarios";
import { Button } from "~/ui/button";

import { AppPanel } from "./app-panel";
import { LabDetails } from "./lab-details";
import { LAB_TOUR, type LabSpot } from "./lab-tour";
import { PhaseCard } from "./phase-card";
import { ScenarioPicker } from "./scenario-picker";
import { StepperBar } from "./stepper-bar";
import { useLabSession } from "./use-lab-session";
import { useLabShortcuts } from "./use-lab-shortcuts";
import { useCurrentStep, useLabState, useLabSteps } from "./use-lab-state";
import { useSourceDraft } from "./use-source-draft";

export interface LabWorkbenchProps {
  scenario: Scenario;
  onScenarioChange: (id: string) => void;
}

export function LabWorkbench({ scenario, onScenarioChange }: LabWorkbenchProps) {
  const source = useSourceDraft({ initialSource: scenario.source });
  const { session, containerRef } = useLabSession({ source: source.applied });
  const tour = useTour<LabSpot>({ storageKey: "react-internals:lab-tour-v2", stops: LAB_TOUR });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const step = useCurrentStep({ session });
  const steps = useLabSteps({ session });
  const cursor = useLabState({ session, select: (state) => state.cursor });
  const pendingWork = useLabState({ session, select: (state) => state.pendingWork });
  const error = useLabState({ session, select: (state) => state.error });
  const setupError = useLabState({ session, select: (state) => state.setupError });
  const logs = useLabState({ session, select: (state) => state.logs });
  const snapshot = step?.snapshot ?? null;
  const idle = cursor >= steps.length - 1 && !pendingWork;

  useLabShortcuts({ session });

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <ScenarioPicker value={scenario.id} onChange={onScenarioChange} />
        <Button size="xs" variant="ghost" className="ml-auto" onClick={tour.start}>
          <CircleHelp className="size-3.5" /> Tour
        </Button>
      </div>

      <TourSpot id="stepper" tour={tour}>
        <StepperBar session={session} />
      </TourSpot>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(20rem,1fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <PhaseCard session={session} />
          <TourSpot id="app" tour={tour} side="right">
            <AppPanel
              source={source}
              containerRef={containerRef}
              viewingHistory={steps.slice(cursor + 1).some((item) => item.tone === "dom")}
              error={setupError ?? error}
              logs={logs}
              hint={idle ? scenario.tryThis : null}
            />
          </TourSpot>
        </div>

        <TourSpot id="canvas" tour={tour} side="left">
          <FiberCanvas
            fibers={snapshot?.fibers ?? {}}
            currentRootId={snapshot?.currentRootId ?? null}
            alternateRootId={snapshot?.alternateRootId ?? null}
            inProgress={
              !!snapshot &&
              (snapshot.renderInProgress || !!snapshot.finishedWorkId || step?.phase === "render")
            }
            workInProgressId={snapshot?.workInProgressId ?? null}
            focusId={step?.fiberId ?? null}
            selectedKey={selectedKey}
            onSelectKey={setSelectedKey}
            renderDetails={(fiber, side) => (
              <FiberInspector
                fiber={fiber}
                fibers={snapshot?.fibers ?? {}}
                focusHookIndex={step?.fiberId === fiber.id ? step.hookIndex : null}
                kindIsInferred={false}
                onSelect={(id) => setSelectedKey(nodeKey(side, id))}
              />
            )}
            className="border-line h-[calc(100dvh-13rem)] min-h-[560px] overflow-hidden rounded-xl border"
          />
        </TourSpot>
      </div>

      <TourSpot id="details" tour={tour} side="top">
        <LabDetails
          session={session}
          steps={steps}
          step={step}
          cursor={cursor}
          snapshot={snapshot}
          compiled={source.compiled}
        />
      </TourSpot>
    </div>
  );
}
