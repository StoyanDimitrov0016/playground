import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/hooks.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { HookOrderDemo } from "~/features/hooks-chapter/hook-order-demo";
import { LinkedListExamples } from "~/features/hooks-chapter/linked-list-examples";

export const Route = createFileRoute("/hooks")({
  component: HooksPage,
});

function HooksPage() {
  return (
    <ChapterLayout to="/hooks" lead="Where hook state lives, and why the order of calls matters.">
      <Lesson
        source={lesson}
        widgets={{ "linked-list": <LinkedListExamples />, "hook-order": <HookOrderDemo /> }}
      />
    </ChapterLayout>
  );
}
