import { useRef, useState } from "react";

import { nodeKey } from "~/features/fiber-tree/build-fiber-graph";
import { FiberCanvas } from "~/features/fiber-tree/fiber-canvas";
import { FiberInspector } from "~/features/inspector/fiber-inspector";
import { ScenarioPicker } from "~/features/lab/scenario-picker";
import { findScenario } from "~/sandbox/scenarios";
import { Panel } from "~/ui/panel";

import { useRealReactRoot } from "./use-real-react-root";

export function RealFibersView() {
  const [scenarioId, setScenarioId] = useState("batching");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const scenario = findScenario(scenarioId);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const real = useRealReactRoot({ source: scenario.source, containerRef });
  const fibers = real.tree?.fibers ?? {};

  return (
    <div className="flex flex-col gap-4">
      <ScenarioPicker
        value={scenarioId}
        onChange={(id) => {
          setScenarioId(id);
          setSelectedKey(null);
        }}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(18rem,1fr)_minmax(0,2fr)]">
        <Panel title="Your app, on real React">
          <div ref={containerRef} className="sandbox-preview bg-surface rounded-lg p-4" />
          {real.error ? <p className="mt-2 font-mono text-xs text-red-300">{real.error}</p> : null}
          {real.logs.length > 0 ? (
            <ol className="border-line text-muted-foreground mt-3 max-h-40 overflow-auto border-t pt-2 font-mono text-[11px]">
              {real.logs.map((line, index) => (
                // oxlint-disable-next-line react/no-array-index-key -- append-only log
                <li key={index}>› {line}</li>
              ))}
            </ol>
          ) : null}
        </Panel>
        <FiberCanvas
          fibers={fibers}
          currentRootId={real.tree?.currentRootId ?? null}
          alternateRootId={real.tree?.alternateRootId ?? null}
          inProgress={false}
          workInProgressId={null}
          focusId={null}
          selectedKey={selectedKey}
          onSelectKey={setSelectedKey}
          renderDetails={(fiber, side) => (
            <FiberInspector
              fiber={fiber}
              fibers={fibers}
              focusHookIndex={null}
              kindIsInferred
              onSelect={(id) => setSelectedKey(nodeKey(side, id))}
            />
          )}
          className="border-line h-[560px] overflow-hidden rounded-xl border"
        />
      </div>
    </div>
  );
}
