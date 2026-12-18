"use no memo";
// The React Compiler would memoize these children on its own and hide the point of the demo,
// so this file opts out: every component here re-renders the way hand-written React does.

import { memo, useId, useState } from "react";

import { DemoBox, useRenderFlash } from "~/features/render-flash/render-flash";

import { Button } from "~/ui/button";
import { ResetButton } from "~/ui/reset-button";
import { Switch } from "~/ui/switch";

interface SkippableProps {
  /** Stands in for "wrapped in memo": while true, React keeps the old output. */
  skip: boolean;
}

/** Same component type whether or not it skips, so toggling never remounts it. */
const skipWhenAsked = (_previous: SkippableProps, next: SkippableProps): boolean => next.skip;

const Title = memo<SkippableProps>(function Title() {
  return <DemoBox name="Title" detail="no props" />;
}, skipWhenAsked);

interface CountProps {
  count: number;
}

function Count({ count }: CountProps) {
  return <DemoBox name="Count" detail={`count = ${count}`} />;
}

const Footer = memo<SkippableProps>(function Footer() {
  return <DemoBox name="Footer" detail="no props" />;
}, skipWhenAsked);

/** A parent with state and three children: which of them run again after setCount? */
/** Reset remounts the figure, so the render counts start again at 1. */
export function RerenderDemo() {
  const [run, setRun] = useState(0);

  return <RerenderFigure key={run} onReset={() => setRun((value) => value + 1)} />;
}

interface RerenderFigureProps {
  onReset: () => void;
}

function RerenderFigure({ onReset }: RerenderFigureProps) {
  const [count, setCount] = useState(0);
  const [memoized, setMemoized] = useState(false);
  const memoId = useId();
  const badgeRef = useRenderFlash();

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="xs" variant="default" onClick={() => setCount(count + 1)}>
          setCount({count + 1})
        </Button>
        <label htmlFor={memoId} className="text-muted-foreground flex items-center gap-2 text-sm">
          <Switch id={memoId} checked={memoized} onCheckedChange={setMemoized} />
          wrap Title and Footer in memo
        </label>
        <ResetButton onClick={onReset} className="ml-auto" />
      </div>

      <div className="border-line flex flex-col gap-2 rounded-lg border border-dashed p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-ink font-mono text-sm">{"<App>"}</p>
          <span
            ref={badgeRef}
            className="text-muted-foreground rounded-sm px-1.5 py-0.5 font-mono text-xs"
          />
        </div>
        <Title skip={memoized} />
        <Count count={count} />
        <Footer skip={memoized} />
      </div>

      <figcaption className="text-faint text-sm">
        A highlight means React called that component again.
      </figcaption>
    </figure>
  );
}
