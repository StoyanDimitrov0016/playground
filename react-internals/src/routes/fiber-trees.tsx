import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/fiber-trees.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { DoubleBufferDiagram } from "~/features/fibers-chapter/double-buffer-diagram";
import { TreeWalk } from "~/features/tree-walk/tree-walk";

export const Route = createFileRoute("/fiber-trees")({
  component: FiberTreesPage,
});

function FiberTreesPage() {
  return (
    <ChapterLayout
      to="/fiber-trees"
      lead="How fibers link into a tree, how React walks it, and which fibers survive a render."
    >
      <Lesson
        source={lesson}
        widgets={{
          walk: <TreeWalk />,
          "double-buffer": <DoubleBufferDiagram />,
        }}
      />
    </ChapterLayout>
  );
}
