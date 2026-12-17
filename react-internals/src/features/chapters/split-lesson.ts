export type LessonPart =
  | { kind: "text"; id: string; text: string }
  | { kind: "widget"; id: string; name: string };

const WIDGET_MARKER = /^<!-- widget:([\w-]+) -->$/gm;

/** Cuts a lesson's Markdown at every `<!-- widget:name -->` line. */
export function splitLesson(source: string): LessonPart[] {
  const parts: LessonPart[] = [];
  let last = 0;

  for (const match of source.matchAll(WIDGET_MARKER)) {
    const text = source.slice(last, match.index).trim();

    if (text) {
      parts.push({ kind: "text", id: `text-${last}`, text });
    }

    parts.push({ kind: "widget", id: `widget-${match.index}`, name: match[1] ?? "" });
    last = match.index + match[0].length;
  }

  const rest = source.slice(last).trim();

  if (rest) {
    parts.push({ kind: "text", id: `text-${last}`, text: rest });
  }

  return parts;
}
