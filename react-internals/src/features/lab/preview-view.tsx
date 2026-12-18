import type { RefObject } from "react";

import type { LogEntry } from "./lab-session";

export interface PreviewViewProps {
  containerRef: RefObject<HTMLDivElement | null>;
  viewingHistory: boolean;
  error: string | null;
  logs: LogEntry[];
}

export function PreviewView({ containerRef, viewingHistory, error, logs }: PreviewViewProps) {
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="bg-surface rounded-lg p-4">
        <div ref={containerRef} className="sandbox-preview" />
      </div>
      {viewingHistory ? (
        <p className="text-faint text-xs">
          This is the page as it is now. The trees on the right show an earlier moment.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-md border border-red-500/50 bg-red-500/10 p-2 font-mono text-xs text-red-300">
          {error}
        </p>
      ) : null}
      {logs.length > 0 ? (
        <ol className="border-line text-muted-foreground max-h-36 overflow-auto border-t pt-2 font-mono text-[11px]">
          {logs.map((entry) => (
            <li key={entry.id}>› {entry.text}</li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
