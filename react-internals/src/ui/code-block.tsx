import { highlight } from "sugar-high";

import { cn } from "./cn";

export interface CodeBlockProps {
  code: string;
  className?: string;
}

export function CodeBlock({ code, className }: CodeBlockProps) {
  const html = highlight(code);

  return (
    <pre
      className={cn(
        "overflow-auto rounded-lg border border-line bg-surface p-3 font-mono text-[12.5px] leading-relaxed",
        className,
      )}
    >
      {/* sugar-high escapes the source and only emits <span> tokens. */}
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
}
