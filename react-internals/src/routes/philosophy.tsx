import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/philosophy.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { RerenderDemo } from "~/features/philosophy-chapter/rerender-demo";

export const Route = createFileRoute("/philosophy")({
  component: PhilosophyPage,
});

function PhilosophyPage() {
  return (
    <ChapterLayout
      to="/philosophy"
      lead="UI as a function of state: why React re-renders so much, and why your state lives outside your components."
    >
      <Lesson source={lesson} widgets={{ rerender: <RerenderDemo /> }} />
    </ChapterLayout>
  );
}
