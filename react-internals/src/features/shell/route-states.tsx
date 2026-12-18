import { Link, useLocation, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";

import { CHAPTERS } from "~/content/chapters";
import { ChapterLayout } from "~/features/chapters/chapter-layout";
import { ArticleColumn, ArticlePage } from "~/ui/article";
import { Button, buttonVariants } from "~/ui/button";
import { Skeleton } from "~/ui/skeleton";

/** A lesson's opening as skeleton bars: a heading, two paragraphs, a code block, a paragraph. */
const LESSON_SHAPE: Array<{ id: string; kind: "heading" | "text" | "code"; lines: string[] }> = [
  { id: "heading", kind: "heading", lines: ["w-2/3"] },
  { id: "first", kind: "text", lines: ["w-full", "w-11/12", "w-3/5"] },
  { id: "second", kind: "text", lines: ["w-full", "w-5/6"] },
  { id: "code", kind: "code", lines: [] },
  { id: "third", kind: "text", lines: ["w-11/12", "w-full", "w-2/5"] },
];

interface SkeletonLineProps {
  width: string;
}

/**
 * One line of text at the line height of its parent, so bars sit where words would. Spans only:
 * a <div> inside <p> or <h2> is invalid HTML, and the parser would close the paragraph early.
 */
function SkeletonLine({ width }: SkeletonLineProps) {
  return (
    <span className="flex h-lh items-center">
      <span
        data-slot="skeleton"
        className={`bg-muted block h-[0.6em] animate-pulse rounded-md ${width}`}
      />
    </span>
  );
}

/** Lesson text as skeleton bars, laid out by the same `.lesson` styles as the real text. */
function LessonSkeleton() {
  return (
    <article aria-hidden className="flex flex-col">
      <ArticleColumn>
        <div className="lesson">
          {LESSON_SHAPE.map((block) => {
            if (block.kind === "heading") {
              return (
                <h2 key={block.id}>
                  <SkeletonLine width={block.lines[0] ?? "w-1/2"} />
                </h2>
              );
            }

            if (block.kind === "code") {
              return <Skeleton key={block.id} className="my-5 h-44 rounded-xl" />;
            }

            return (
              <p key={block.id}>
                {block.lines.map((width) => (
                  <SkeletonLine key={width} width={width} />
                ))}
              </p>
            );
          })}
        </div>
      </ArticleColumn>
    </article>
  );
}

/**
 * Shown while a chapter's code loads, and as the server's placeholder for client-only chapters.
 * It is the real chapter frame (title, lead, previous and next) around a skeleton of the lesson.
 */
export function ChapterPending() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const chapter =
    CHAPTERS.find((candidate) => candidate.to === pathname && candidate.to !== "/") ?? null;

  return (
    <>
      {chapter ? (
        <ChapterLayout to={chapter.to}>
          <LessonSkeleton />
        </ChapterLayout>
      ) : (
        <ArticlePage>
          <LessonSkeleton />
        </ArticlePage>
      )}
      <output className="sr-only">Loading the chapter…</output>
    </>
  );
}

/** Any error thrown while rendering a page. The sidebar stays, so the reader can move on. */
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : String(error);

  return (
    <ArticlePage>
      <ArticleColumn>
        <div
          role="alert"
          className="border-line bg-panel flex flex-col gap-4 rounded-xl border p-6"
        >
          <div>
            <h1 className="text-ink text-2xl font-semibold tracking-tight">
              This page stopped working
            </h1>
            <p className="text-muted-foreground mt-2">
              Something threw while it rendered. Trying again usually helps; if it does not, the
              message below says what went wrong.
            </p>
          </div>
          <pre className="border-line bg-surface text-faint overflow-x-auto rounded-lg border p-3 font-mono text-xs whitespace-pre-wrap">
            {message}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="default"
              onClick={() => {
                // Re-runs the route and resets this error boundary.
                void router.invalidate();
              }}
            >
              <RotateCcw /> Try again
            </Button>
            <Link to="/" className={buttonVariants({ variant: "outline" })}>
              Back to the map
            </Link>
          </div>
        </div>
      </ArticleColumn>
    </ArticlePage>
  );
}

/** A URL that is not a chapter. */
export function RouteNotFound() {
  return (
    <ArticlePage>
      <ArticleColumn className="flex flex-col items-start gap-4">
        <p className="text-faint font-mono text-xs">404</p>
        <h1 className="text-ink text-3xl font-semibold tracking-tight">
          This page is not part of the guide
        </h1>
        <p className="text-muted-foreground">
          Pick a chapter from the sidebar, or start from the map.
        </p>
        <Link to="/" className={buttonVariants({ variant: "outline" })}>
          Back to the map
        </Link>
      </ArticleColumn>
    </ArticlePage>
  );
}
