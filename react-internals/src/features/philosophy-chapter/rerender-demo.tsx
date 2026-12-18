"use no memo";
// The React Compiler would memoize these children on its own and hide the point of the demo,
// so this file opts out: every component here re-renders the way hand-written React does.

import { memo, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";

import { Button } from "~/ui/button";
import { Switch } from "~/ui/switch";

/** Counts this component's committed renders and flashes its badge each time it renders. */
function useRenderFlash(): RefObject<HTMLSpanElement | null> {
  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const renders = useRef(0);
  const counted = useRef<object | null>(null);
  // A new object per render. StrictMode runs a mount's effects twice in development; both runs
  // see the same object, so each committed render is counted once.
  const thisRender = {};

  // No dependency list: runs after every render of this component, and only then.
  useLayoutEffect(() => {
    if (counted.current === thisRender) {
      return;
    }

    counted.current = thisRender;
    renders.current += 1;

    const badge = badgeRef.current;

    if (!badge) {
      return;
    }

    badge.textContent = `rendered ${renders.current}×`;
    badge.animate(
      [{ backgroundColor: "color-mix(in srgb, var(--color-pkg-react) 45%, transparent)" }, {}],
      { duration: 700, easing: "ease-out" },
    );
  });

  return badgeRef;
}

interface DemoBoxProps {
  name: string;
  detail: string;
}

function DemoBox({ name, detail }: DemoBoxProps) {
  const badgeRef = useRenderFlash();

  return (
    <div className="border-line bg-surface flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
      <div className="min-w-0">
        <p className="text-ink font-mono text-sm">{`<${name}>`}</p>
        <p className="text-faint truncate text-xs">{detail}</p>
      </div>
      <span
        ref={badgeRef}
        className="text-muted-foreground shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-xs"
      />
    </div>
  );
}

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
export function RerenderDemo() {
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
