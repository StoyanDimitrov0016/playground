import type { ReactNode } from "react";

import { cn } from "./cn";
import { HighlightedCode } from "./highlighted-code";
import type { CodeLanguage } from "./highlighter";

export interface CodeFrameProps {
  children: ReactNode;
  className?: string | null;
  /** Take the frame out of focus and the accessibility tree, e.g. while it is hidden. */
  inert?: boolean;
}

/** The box every code sample sits in. Use it directly when parts of the code are interactive. */
export function CodeFrame({ children, className = null, inert = false }: CodeFrameProps) {
  return (
    <pre
      inert={inert}
      className={cn(
        "overflow-auto rounded-lg border border-line bg-surface p-3 font-mono text-[12.5px]/relaxed",
        className,
      )}
    >
      {children}
    </pre>
  );
}

export interface CodeBlockProps {
  code: string;
  lang?: CodeLanguage;
  className?: string | null;
}

export function CodeBlock({ code, lang = "tsx", className = null }: CodeBlockProps) {
  return (
    <CodeFrame className={className}>
      <HighlightedCode code={code} lang={lang} />
    </CodeFrame>
  );
}
