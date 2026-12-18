"use no memo";
// useRenderFlash relies on a new object every render; the React Compiler would cache it.

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

/*
 * Render badges for live demos. Files using these should start with "use no memo": the React
 * Compiler would otherwise memoize the demo components and hide the re-renders they show.
 */

/** Counts this component's committed renders and flashes its badge each time it renders. */
export function useRenderFlash(): RefObject<HTMLSpanElement | null> {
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

export interface DemoBoxProps {
  name: string;
  detail: ReactNode;
  /** Child boxes, drawn indented inside this one. */
  children?: ReactNode;
}

export function DemoBox({ name, detail, children = null }: DemoBoxProps) {
  const badgeRef = useRenderFlash();

  return (
    <div className="border-line bg-surface flex flex-col gap-2 rounded-lg border p-2 sm:px-3">
      {/* On a narrow screen the badge wraps under the name instead of covering it. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <p className="text-ink font-mono text-sm wrap-anywhere">{`<${name}>`}</p>
          <p className="text-faint text-xs">{detail}</p>
        </div>
        <span
          ref={badgeRef}
          className="text-muted-foreground shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-xs"
        />
      </div>
      {children ? <div className="flex flex-col gap-2 pl-2 sm:pl-4">{children}</div> : null}
    </div>
  );
}
