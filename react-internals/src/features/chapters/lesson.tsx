import type { ReactNode } from "react";

import { ArticleColumn } from "~/ui/article";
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
          <ArticleColumn key={part.id}>
            <Markdown source={part.text} variant="lesson" />
          </ArticleColumn>
        ) : (
          <ArticleColumn key={part.id} width={part.width} className="my-10">
            {widgets[part.name] ?? null}
          </ArticleColumn>
        ),
      )}
    </article>
  );
}
