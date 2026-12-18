import { Link, useLocation, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";

import { CHAPTERS } from "~/content/chapters";
import { ArticleColumn, ArticlePage } from "~/ui/article";
import { Button, buttonVariants } from "~/ui/button";
import { Skeleton } from "~/ui/skeleton";

const TEXT_LINES = ["w-full", "w-11/12", "w-5/6", "w-4/5"];
const SCENARIO_CHIPS = ["w-32", "w-20", "w-28", "w-36", "w-32", "w-36", "w-28"].map(
  (width, index) => ({ id: `chip-${index}`, width }),
);

/**
 * Shown while a chapter's code loads, and as the server's placeholder for client-only chapters.
 * The heading is real (the chapter is known from the URL); only the body is a skeleton.
 */
export function ChapterPending() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const chapter = CHAPTERS.find((candidate) => candidate.to === pathname) ?? null;

  return (
    <ArticlePage>
      <ArticleColumn>
        <header>
          {chapter ? (
            <>
              <p className="text-faint font-mono text-xs">{chapter.number} · loading</p>
              <h1 className="text-ink mt-2 text-4xl font-semibold tracking-tight">
                {chapter.title}
              </h1>
            </>
          ) : (
            <>
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-9 w-3/4" />
            </>
          )}
          <Skeleton className="mt-4 h-5 w-5/6" />
        </header>
      </ArticleColumn>

      <ArticleColumn className="flex flex-col gap-3">
        {TEXT_LINES.map((width) => (
          <Skeleton key={width} className={`h-4 ${width}`} />
        ))}
      </ArticleColumn>

      <ArticleColumn width="wide">
        <Skeleton className="h-80 w-full rounded-xl" />
      </ArticleColumn>
      <output className="sr-only">Loading the chapter…</output>
    </ArticlePage>
  );
}

/** The lab's placeholder: its toolbar, the stepper and the two-column workbench. */
export function LabPending() {
  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap gap-1.5">
        {SCENARIO_CHIPS.map((chip) => (
          <Skeleton key={chip.id} className={`h-7 ${chip.width}`} />
        ))}
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-[minmax(20rem,1fr)_minmax(0,2fr)]">
        <Skeleton className="h-[480px] rounded-xl" />
        <Skeleton className="h-[480px] rounded-xl" />
      </div>
      <output className="sr-only">Loading the lab…</output>
    </div>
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
