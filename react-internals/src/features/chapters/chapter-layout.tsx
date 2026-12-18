import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { CHAPTERS, type Chapter } from "~/content/chapters";
import { ArticleColumn, ArticlePage } from "~/ui/article";

export interface ChapterLayoutProps {
  to: Chapter["to"];
  lead: ReactNode;
  children: ReactNode;
}

/** Shared frame for every chapter: where you are, what it covers, and the way back/forward. */
export function ChapterLayout({ to, lead, children }: ChapterLayoutProps) {
  const index = CHAPTERS.findIndex((chapter) => chapter.to === to);
  const chapter = CHAPTERS[index] ?? null;
  const previous = CHAPTERS[index - 1] ?? null;
  const next = CHAPTERS[index + 1] ?? null;

  if (!chapter) {
    throw new Error(`Unknown chapter ${to}`);
  }

  return (
    <ArticlePage>
      <ArticleColumn>
        <header>
          <p className="text-faint font-mono text-xs">
            {chapter.number} ·{" "}
            <Link to="/" className="hover:text-ink">
              back to the map
            </Link>
          </p>
          <h1 className="text-ink mt-2 text-4xl font-semibold tracking-tight">{chapter.title}</h1>
          <div className="text-muted-foreground mt-3 text-lg">{lead}</div>
        </header>
      </ArticleColumn>

      {children}

      <ArticleColumn>
        <nav className="border-line flex items-center justify-between border-t pt-6 text-sm">
          {previous ? (
            <Link
              to={previous.to}
              className="text-muted-foreground hover:text-ink flex items-center gap-1"
            >
              <ArrowLeft className="size-4" /> {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              to={next.to}
              className="text-muted-foreground hover:text-ink flex items-center gap-1"
            >
              {next.title} <ArrowRight className="size-4" />
            </Link>
          ) : null}
        </nav>
      </ArticleColumn>
    </ArticlePage>
  );
}
