import type { Snapshot, Step } from "~/engine";
import { RuntimeView } from "~/features/runtime/runtime-view";
import type { CompileOutcome } from "~/sandbox/compile";
import { Button } from "~/ui/button";
import { CodeBlock } from "~/ui/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/ui/tabs";

import type { LabSession } from "./lab-session";
import { StepCard } from "./step-card";
import { StepLog } from "./step-log";
import { Timeline } from "./timeline";

export interface LabDetailsProps {
  session: LabSession;
  steps: readonly Step[];
  step: Step | null;
  cursor: number;
  snapshot: Snapshot | null;
  compiled: CompileOutcome;
}

/** The fine print: every internal call, the queues, and the compiled code. A steady height, capped by the screen. */
export function LabDetails({ session, steps, step, cursor, snapshot, compiled }: LabDetailsProps) {
  return (
    <Tabs
      defaultValue="steps"
      className="border-line bg-panel flex h-[min(28rem,70dvh)] flex-col rounded-xl border"
    >
      <TabsList variant="line">
        <TabsTrigger value="steps">Every step</TabsTrigger>
        <TabsTrigger value="runtime">Queues &amp; lanes</TabsTrigger>
        <TabsTrigger value="compiled">Compiled code</TabsTrigger>
      </TabsList>

      <TabsContent
        value="steps"
        className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
      >
        <div className="flex min-h-0 flex-col gap-3 overflow-auto">
          <div className="flex items-center gap-2">
            <Button size="xs" variant="ghost" onClick={session.prev} disabled={cursor <= 0}>
              ← one step
            </Button>
            <Button size="xs" variant="ghost" onClick={session.next}>
              one step →
            </Button>
            <span className="text-faint text-xs">Shift + ← →</span>
          </div>
          <StepCard step={step} total={steps.length} />
        </div>
        <div className="flex min-h-0 flex-col gap-2">
          <Timeline steps={steps} cursor={cursor} onSeek={session.seek} />
          <div data-scroll-container className="min-h-0 flex-1 overflow-auto">
            <StepLog steps={steps} cursor={cursor} onSeek={session.seek} />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="runtime" className="min-h-0 flex-1 overflow-auto p-4">
        <RuntimeView snapshot={snapshot} />
      </TabsContent>

      <TabsContent value="compiled" className="min-h-0 flex-1 overflow-auto p-4">
        {compiled.ok ? (
          <CodeBlock code={compiled.result.display} />
        ) : (
          <p className="font-mono text-xs text-red-300">{compiled.error}</p>
        )}
      </TabsContent>
    </Tabs>
  );
}
