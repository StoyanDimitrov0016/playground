import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/real.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { RealFibersView } from "~/features/real-fibers/real-fibers-view";

export const Route = createFileRoute("/real")({
  ssr: false,
  component: RealPage,
});

function RealPage() {
  return (
    <ChapterLayout to="/real" lead="The same trees, read straight out of the real React 19.">
      <Lesson source={lesson} widgets={{ real: <RealFibersView /> }} />
    </ChapterLayout>
  );
}
