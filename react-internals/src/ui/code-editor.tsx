import type { KeyboardEvent } from "react";

import { cn } from "./cn";
import { HighlightedCode } from "./highlighted-code";

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  className?: string;
}

const INDENT = "  ";

/**
 * A plain textarea drawn on top of a highlighted copy of the same text. The textarea's own text
 * is transparent, so you see the colors but type and select in a native field.
 *
 * Both layers share one grid cell and the highlighted copy sets its size, so the editor grows
 * with the code. Give it a height or max height to scroll instead: the outer box scrolls both
 * layers together.
 */
export function CodeEditor({ value, onChange, onSubmit, className }: CodeEditorProps) {
  // A trailing newline needs a visible character, or the last empty line collapses.
  const shown = value.endsWith("\n") ? `${value} ` : value;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && onSubmit) {
      event.preventDefault();
      onSubmit();

      return;
    }

    if (event.key !== "Tab" || event.shiftKey) {
      return;
    }

    event.preventDefault();

    const target = event.currentTarget;
    const { selectionStart, selectionEnd } = target;

    onChange(`${value.slice(0, selectionStart)}${INDENT}${value.slice(selectionEnd)}`);
    requestAnimationFrame(() => {
      target.selectionStart = selectionStart + INDENT.length;
      target.selectionEnd = selectionStart + INDENT.length;
    });
  };

  const shared = "m-0 p-3 font-mono text-[12.5px]/relaxed whitespace-pre tab-size-2";

  return (
    <div className={cn("min-h-0 overflow-auto", className)}>
      <div className="grid min-h-full w-max min-w-full">
        <pre aria-hidden className={cn(shared, "pointer-events-none col-start-1 row-start-1")}>
          <HighlightedCode code={shown} />
        </pre>
        <textarea
          value={value}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Code editor"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className={cn(
            shared,
            "caret-ink selection:bg-pkg-react/30 col-start-1 row-start-1 size-full resize-none overflow-hidden bg-transparent text-transparent outline-none",
          )}
        />
      </div>
    </div>
  );
}
