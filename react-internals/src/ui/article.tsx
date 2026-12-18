import type { ReactNode } from "react";

import { cn } from "./cn";

export interface ArticlePageProps {
  className?: string;
  children: ReactNode;
}

/** The frame for every reading page: centered, with room for wide figures. */
export function ArticlePage({ className, children }: ArticlePageProps) {
  return (
    <main className={cn("mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12", className)}>
      {children}
    </main>
  );
}

export interface ArticleColumnProps {
  /**
   * "text": the reading column, about 70 characters per line at 18px, the range typography
   * guides recommend. "wide": figures, demos and grids that need more room.
   */
  width?: "text" | "wide";
  className?: string;
  children: ReactNode;
}

/** One centered column inside an ArticlePage. Text and wide columns share the same center. */
export function ArticleColumn({ width = "text", className, children }: ArticleColumnProps) {
  return (
    <div className={cn("mx-auto w-full", width === "text" ? "max-w-2xl" : "max-w-6xl", className)}>
      {children}
    </div>
  );
}
