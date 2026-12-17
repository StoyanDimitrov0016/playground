import { useEffect } from "react";

import type { LabSession } from "./lab-session";

export interface UseLabShortcutsOptions {
  session: LabSession;
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/** ← / → move a phase, Shift + ← / → move one step, Space play/pause, End run to idle. */
export function useLabShortcuts({ session }: UseLabShortcutsOptions): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isTyping(event.target)) {
        return;
      }

      const actions: Record<string, () => void> = {
        ArrowRight: event.shiftKey ? session.next : session.nextStage,
        ArrowLeft: event.shiftKey ? session.prev : session.prevStage,
        " ": session.togglePlay,
        End: session.runToIdle,
      };
      const action = actions[event.key];

      if (!action) {
        return;
      }

      event.preventDefault();
      action();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [session]);
}
