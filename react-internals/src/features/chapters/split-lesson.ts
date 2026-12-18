export type LessonPart =
  | { kind: "text"; id: string; text: string }
  | { kind: "widget"; id: string; name: string; width: WidgetWidth };

/** "wide" breaks out of the text column; "text" stays inside it. */
export type WidgetWidth = "text" | "wide";

const WIDGET_MARKER = /^<!-- widget:([\w-]+)(?: (text|wide))? -->$/gm;

/**
 * Cuts a lesson's Markdown at every `<!-- widget:name -->` line. Add `text` after the name
 * (`<!-- widget:name text -->`) to keep the widget as narrow as the text around it.
 */
export function splitLesson(source: string): LessonPart[] {
  const parts: LessonPart[] = [];
  let last = 0;

  for (const match of source.matchAll(WIDGET_MARKER)) {
    const text = source.slice(last, match.index).trim();

    if (text) {
      parts.push({ kind: "text", id: `text-${last}`, text });
    }

    parts.push({
      kind: "widget",
      id: `widget-${match.index}`,
      name: match[1] ?? "",
      width: match[2] === "text" ? "text" : "wide",
    });
    last = match.index + match[0].length;
  }

  const rest = source.slice(last).trim();

  if (rest) {
    parts.push({ kind: "text", id: `text-${last}`, text: rest });
  }

  return parts;
}
