import { createHighlighter } from "@tanstack/highlight/core";
import { json } from "@tanstack/highlight/languages/json";
import { tsx } from "@tanstack/highlight/languages/tsx";

/**
 * The one highlighter for the whole app. Only the languages the lessons use are registered;
 * `tsx` also covers the `js` and `jsx` fences, so they are aliased to it.
 */
export const highlighter = createHighlighter({ languages: [tsx, json], fallbackLanguage: "tsx" });

export type CodeLanguage = "tsx" | "json";

/** Map a Markdown fence name to a registered language. Unknown or missing names read as `tsx`. */
export function toCodeLanguage(fence: string | null): CodeLanguage {
  if (fence === "json") {
    return "json";
  }

  return "tsx";
}
