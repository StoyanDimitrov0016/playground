import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/fibers.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { FiberCatalog } from "~/features/fibers-chapter/fiber-catalog";

export const Route = createFileRoute("/fibers")({
  component: FibersPage,
});

function FibersPage() {
  return (
    <ChapterLayout to="/fibers">
      <Lesson
        source={lesson}
        widgets={{
          catalog: <FiberCatalog />,
        }}
      />
    </ChapterLayout>
  );
}
