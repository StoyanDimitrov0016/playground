import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/fibers.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { DoubleBufferDiagram } from "~/features/fibers-chapter/double-buffer-diagram";
import { PointerDiagram } from "~/features/fibers-chapter/pointer-diagram";

export const Route = createFileRoute("/fibers")({
  component: FibersPage,
});

function FibersPage() {
  return (
    <ChapterLayout to="/fibers" lead="How React remembers your components between renders.">
      <Lesson
        source={lesson}
        widgets={{ pointers: <PointerDiagram />, "double-buffer": <DoubleBufferDiagram /> }}
      />
    </ChapterLayout>
  );
}
