import { useRouterState } from "@tanstack/react-router";

import { CHAPTERS } from "~/content/chapters";
import { SidebarTrigger } from "~/ui/sidebar";

/** A thin bar over the page: the sidebar toggle and where you are. */
export function AppTopBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const chapter = CHAPTERS.find((item) => item.to === pathname) ?? null;

  return (
    <header className="border-line bg-surface/90 sticky top-0 z-30 flex h-11 items-center gap-2 border-b px-2 backdrop-blur-sm">
      <SidebarTrigger />
      {chapter ? (
        <p className="text-muted-foreground truncate text-sm">
          <span className="text-faint mr-2 font-mono text-xs">{chapter.number}</span>
          {chapter.short}
        </p>
      ) : null}
    </header>
  );
}
