import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/lifecycle.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { LifecycleDemo } from "~/features/lifecycle-chapter/lifecycle-demo";

export const Route = createFileRoute("/lifecycle")({
  component: LifecyclePage,
});

function LifecyclePage() {
  return (
    <ChapterLayout
      to="/lifecycle"
      lead="Class methods and effects, and which phase of React each one runs in."
    >
      <Lesson source={lesson} widgets={{ lifecycle: <LifecycleDemo /> }} />
    </ChapterLayout>
  );
}
