import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/hooks.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { HookOrderDemo } from "~/features/hooks-chapter/hook-order-demo";
import { SAMPLE_HOOKS } from "~/features/hooks-chapter/sample-hook-list";
import { HookList } from "~/features/inspector/hook-list";

export const Route = createFileRoute("/hooks")({
  component: HooksPage,
});

function HooksPage() {
  return (
    <ChapterLayout to="/hooks" lead="Where your state lives, and why hook order matters.">
      <Lesson
        source={lesson}
        widgets={{
          "hook-list": (
            <div className="border-line bg-panel max-w-md rounded-xl border p-4">
              <p className="text-faint mb-3 font-mono text-xs">Counter fiber · memoizedState</p>
              <HookList hooks={SAMPLE_HOOKS} focusIndex={0} kindIsInferred={false} />
            </div>
          ),
          "hook-order": <HookOrderDemo />,
        }}
      />
    </ChapterLayout>
  );
}
