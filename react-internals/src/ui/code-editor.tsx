import { useRef, type KeyboardEvent } from "react";
import { highlight } from "sugar-high";

import { cn } from "./cn";

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  className?: string;
}

const INDENT = "  ";

/**
 * A plain textarea drawn on top of a highlighted copy of the same text. The textarea's own text
 * is transparent, so you see the colors but type, select and scroll in a native field.
 */
export function CodeEditor({ value, onChange, onSubmit, className }: CodeEditorProps) {
  const highlightRef = useRef<HTMLPreElement | null>(null);
  // A trailing newline needs a visible character, or the last empty line collapses.
  const html = highlight(value.endsWith("\n") ? `${value} ` : value);

  const syncScroll = (target: HTMLTextAreaElement): void => {
    const layer = highlightRef.current;

    if (!layer) {
      return;
    }

    layer.scrollTop = target.scrollTop;
    layer.scrollLeft = target.scrollLeft;
  };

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
    <div className={cn("relative min-h-0 overflow-hidden", className)}>
      <pre
        ref={highlightRef}
        aria-hidden
        className={cn(shared, "pointer-events-none absolute inset-0 overflow-hidden")}
      >
        {/* sugar-high escapes the source and only emits <span> tokens. */}
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
      <textarea
        value={value}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        aria-label="Code editor"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onScroll={(event) => syncScroll(event.currentTarget)}
        className={cn(
          shared,
          "caret-ink selection:bg-pkg-react/30 relative block size-full resize-none overflow-auto bg-transparent text-transparent outline-none",
        )}
      />
    </div>
  );
}
