import { Link, useRouterState } from "@tanstack/react-router";

import { CHAPTERS } from "~/content/chapters";
import { cn } from "~/ui/cn";

export function AppHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <header className="border-line bg-surface/90 sticky top-0 z-30 border-b backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1800px] items-center gap-6 px-4 py-2">
        <Link to="/" className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="text-ink font-semibold">Inside React</span>
          <span className="text-faint font-mono text-[11px]">19.x</span>
        </Link>
        <nav className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {CHAPTERS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "rounded-md px-2 py-1 text-xs whitespace-nowrap text-muted transition-colors hover:text-ink",
                item.to === pathname && "bg-panel-2 text-ink",
              )}
            >
              <span className="text-faint mr-1 font-mono">{item.number}</span>
              {item.short}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
