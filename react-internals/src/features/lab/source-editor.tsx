import { Play, RotateCcw } from "lucide-react";

import { Button } from "~/ui/button";
import { CodeEditor } from "~/ui/code-editor";

import type { SourceDraft } from "./use-source-draft";

export interface SourceEditorProps {
  source: SourceDraft;
}

export function SourceEditor({ source }: SourceEditorProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <CodeEditor
        value={source.draft}
        onChange={source.setDraft}
        onSubmit={source.apply}
        className="h-[min(30rem,65dvh)]"
      />
      <div className="border-line flex items-center gap-1 border-t px-2 py-1.5">
        <Button size="xs" variant="default" disabled={!source.dirty} onClick={source.apply}>
          <Play className="size-3" /> Run
        </Button>
        <Button size="xs" variant="ghost" onClick={source.reset}>
          <RotateCcw className="size-3" /> Reset
        </Button>
        <span className="text-faint ml-auto text-[11px]">Ctrl + Enter</span>
      </div>
    </div>
  );
}
