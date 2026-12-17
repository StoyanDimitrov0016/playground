import type { RefObject } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/ui/tabs";

import type { LogEntry } from "./lab-session";
import { PreviewView } from "./preview-view";
import { SourceEditor } from "./source-editor";
import type { SourceDraft } from "./use-source-draft";

export interface AppPanelProps {
  source: SourceDraft;
  containerRef: RefObject<HTMLDivElement | null>;
  viewingHistory: boolean;
  error: string | null;
  logs: LogEntry[];
  /** What to try next, shown above the app while React is idle. */
  hint: string | null;
}

/** The user's side of things: the running app, and the code behind it. */
export function AppPanel({
  source,
  containerRef,
  viewingHistory,
  error,
  logs,
  hint,
}: AppPanelProps) {
  return (
    <Tabs
      defaultValue="app"
      className="border-line bg-panel flex min-h-0 flex-col rounded-xl border"
    >
      <TabsList>
        <TabsTrigger value="app">Your app</TabsTrigger>
        <TabsTrigger value="code">Code{source.dirty ? " •" : ""}</TabsTrigger>
      </TabsList>
      {/* forceMount keeps the preview's DOM alive while the code tab is open. */}
      <TabsContent value="app" forceMount className="data-[state=inactive]:hidden">
        {hint ? (
          <p className="border-pkg-react/40 bg-pkg-react/10 text-ink mx-3 mt-3 rounded-lg border px-3 py-2 text-sm">
            {hint}
          </p>
        ) : null}
        <PreviewView
          containerRef={containerRef}
          viewingHistory={viewingHistory}
          error={error}
          logs={logs}
        />
      </TabsContent>
      <TabsContent value="code" className="min-h-0 flex-1">
        <SourceEditor source={source} />
      </TabsContent>
    </Tabs>
  );
}
