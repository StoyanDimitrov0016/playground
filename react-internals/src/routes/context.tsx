import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/context.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { ContextDemo } from "~/features/context-chapter/context-demo";
import { DependencyList } from "~/features/context-chapter/dependency-list";
import { PropagationWalk } from "~/features/context-chapter/propagation-walk";
import { ProviderStack } from "~/features/context-chapter/provider-stack";

export const Route = createFileRoute("/context")({
  component: ContextPage,
});

function ContextPage() {
  return (
    <ChapterLayout to="/context">
      <Lesson
        source={lesson}
        widgets={{
          context: <ContextDemo />,
          "provider-stack": <ProviderStack />,
          "dependency-list": <DependencyList />,
          propagation: <PropagationWalk />,
        }}
      />
    </ChapterLayout>
  );
}
