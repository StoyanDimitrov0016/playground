import { useHotkeys } from "@tanstack/react-hotkeys";

import type { LabSession } from "./lab-session";

export interface UseLabShortcutsOptions {
  session: LabSession;
}

/**
 * ← / → move a phase, Shift + ← / → move one step, Space play/pause, End run to idle.
 * Page-wide; TanStack Hotkeys ignores them while you type in the code editor.
 */
export function useLabShortcuts({ session }: UseLabShortcutsOptions): void {
  useHotkeys([
    { hotkey: "ArrowRight", callback: session.nextStage },
    { hotkey: "ArrowLeft", callback: session.prevStage },
    { hotkey: "Shift+ArrowRight", callback: session.next },
    { hotkey: "Shift+ArrowLeft", callback: session.prev },
    { hotkey: "Space", callback: session.togglePlay },
    { hotkey: "End", callback: session.runToIdle },
  ]);
}
