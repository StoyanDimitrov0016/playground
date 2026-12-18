import { Link } from "@tanstack/react-router";

import { CHAPTERS } from "~/content/chapters";

/** The chapters as one path to walk, in order. */
export function ChapterCards() {
  return (
    <ol className="grid gap-px overflow-hidden rounded-2xl sm:grid-cols-2 lg:grid-cols-4">
      {CHAPTERS.filter((chapter) => chapter.to !== "/").map((chapter) => (
        <li key={chapter.to} className="bg-line">
          <Link
            to={chapter.to}
            className="bg-panel hover:bg-panel-2 flex h-full flex-col gap-1 p-4 transition-colors"
          >
            <span className="text-faint font-mono text-xs">{chapter.number}</span>
            <span className="text-ink font-medium">{chapter.short}</span>
            <span className="text-muted text-sm">{chapter.blurb}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
