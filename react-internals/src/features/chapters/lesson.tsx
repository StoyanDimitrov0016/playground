import type { ReactNode } from "react";

import { Markdown } from "~/ui/markdown";

import { splitLesson } from "./split-lesson";

export interface LessonProps {
  source: string;
  /** Interactive pieces, placed where the Markdown says `<!-- widget:name -->`. */
  widgets: Record<string, ReactNode>;
}

/** A chapter read top to bottom: text, then the thing it talks about, then more text. */
export function Lesson({ source, widgets }: LessonProps) {
  return (
    <article className="flex flex-col">
      {splitLesson(source).map((part) =>
        part.kind === "text" ? (
          <Markdown key={part.id} source={part.text} variant="lesson" />
        ) : (
          <div key={part.id} className="my-8">
            {widgets[part.name] ?? null}
          </div>
        ),
      )}
    </article>
  );
}
