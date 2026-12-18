import { useEffect, useRef, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

export interface IsolatedRootProps {
  children: ReactNode;
  className?: string;
}

/**
 * Renders its children into a separate React root, so they are not affected by the app's own
 * settings, such as StrictMode.
 */
export function IsolatedRoot({ children, className }: IsolatedRootProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<Root | null>(null);

  useEffect(() => {
    const host = hostRef.current;

    if (!host) {
      return;
    }

    // A fresh container each time, so a remount never reuses one that is still unmounting.
    const container = document.createElement("div");

    host.append(container);

    const root = createRoot(container);

    rootRef.current = root;

    return () => {
      rootRef.current = null;

      // A root cannot unmount while React is rendering, so wait for the current work to end.
      queueMicrotask(() => {
        root.unmount();
        container.remove();
      });
    };
  }, []);

  useEffect(() => {
    rootRef.current?.render(children);
  }, [children]);

  return <div ref={hostRef} className={className} />;
}
