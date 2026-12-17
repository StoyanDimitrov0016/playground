import { useState } from "react";

import { compileJsx, type CompileOutcome } from "~/sandbox/compile";

export interface UseSourceDraftOptions {
  initialSource: string;
}

export interface SourceDraft {
  applied: string;
  draft: string;
  dirty: boolean;
  compiled: CompileOutcome;
  setDraft: (value: string) => void;
  apply: () => void;
  reset: () => void;
}

/** Keeps an editable draft separate from the source the engine is running. */
export function useSourceDraft({ initialSource }: UseSourceDraftOptions): SourceDraft {
  const [applied, setApplied] = useState(initialSource);
  const [draft, setDraft] = useState(initialSource);
  const [trackedInitial, setTrackedInitial] = useState(initialSource);

  if (trackedInitial !== initialSource) {
    setTrackedInitial(initialSource);
    setApplied(initialSource);
    setDraft(initialSource);
  }

  return {
    applied,
    draft,
    dirty: draft !== applied,
    compiled: compileJsx(applied),
    setDraft,
    apply: () => setApplied(draft),
    reset: () => {
      setDraft(initialSource);
      setApplied(initialSource);
    },
  };
}
