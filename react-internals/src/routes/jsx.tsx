import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/jsx.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { JsxExplorer } from "~/features/jsx-explorer/jsx-explorer";

export const Route = createFileRoute("/jsx")({
  ssr: false,
  component: JsxPage,
});

function JsxPage() {
  return (
    <ChapterLayout to="/jsx" lead="What your JSX turns into before React ever sees it.">
      <Lesson source={lesson} widgets={{ explorer: <JsxExplorer /> }} />
    </ChapterLayout>
  );
}
