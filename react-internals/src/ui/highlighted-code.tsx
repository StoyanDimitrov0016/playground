import type { ReactNode } from "react";

import { highlighter, type CodeLanguage } from "./highlighter";

export interface HighlightedCodeProps {
  code: string;
  lang?: CodeLanguage;
}

/**
 * A piece of code with the app's syntax colors, inline. Put it inside a `CodeFrame`.
 * Tokens become plain React spans, so no HTML string is injected.
 */
export function HighlightedCode({ code, lang = "tsx" }: HighlightedCodeProps) {
  const { tokens } = highlighter.tokenize(code, { lang });
  const parts: ReactNode[] = [];
  let offset = 0;

  for (const token of tokens) {
    if (!token.className) {
      parts.push(token.value);
    } else {
      // A token's start offset is unique in the code, so it makes a stable key.
      parts.push(
        <span key={offset} className={`th-${token.className}`}>
          {token.value}
        </span>,
      );
    }

    offset += token.value.length;
  }

  return <code>{parts}</code>;
}
