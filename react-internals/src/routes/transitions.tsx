import { createFileRoute } from "@tanstack/react-router";

import lesson from "~/content/lessons/transitions.md?raw";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { Lesson } from "~/features/chapters/lesson";
import { EventPath } from "~/features/transitions-chapter/event-path";
import { LanePicker } from "~/features/transitions-chapter/lane-picker";
import { SliceTimeline } from "~/features/transitions-chapter/slice-timeline";
import { TypingLagDemo } from "~/features/transitions-chapter/typing-lag-demo";

export const Route = createFileRoute("/transitions")({
  component: TransitionsPage,
});

function TransitionsPage() {
  return (
    <ChapterLayout to="/transitions">
      <Lesson
        source={lesson}
        widgets={{
          "typing-lag": <TypingLagDemo />,
          "event-path": <EventPath />,
          "lane-picker": <LanePicker />,
          "slice-timeline": <SliceTimeline />,
        }}
      />
    </ChapterLayout>
  );
}
