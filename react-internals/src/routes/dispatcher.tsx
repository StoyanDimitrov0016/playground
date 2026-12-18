import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/dispatcher.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { DispatcherTimeline } from "~/features/hooks-chapter/dispatcher-timeline";
import { SAMPLE_HOOKS } from "~/features/hooks-chapter/sample-hook-list";
import { HookList } from "~/features/inspector/hook-list";

export const Route = createFileRoute("/dispatcher")({
  component: DispatcherPage,
});

function DispatcherPage() {
  return (
    <ChapterLayout
      to="/dispatcher"
      lead="How a call to useState reaches React, and what setState really does."
    >
      <Lesson
        source={lesson}
        widgets={{
          "dispatcher-timeline": <DispatcherTimeline />,
          "hook-list": (
            <div className="border-line bg-panel rounded-xl border p-4">
              <p className="text-faint mb-3 font-mono text-xs">Counter fiber · memoizedState</p>
              <HookList hooks={SAMPLE_HOOKS} focusIndex={0} kindIsInferred={false} />
            </div>
          ),
        }}
      />
    </ChapterLayout>
  );
}
