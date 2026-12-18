import { useNavigate } from "@tanstack/react-router";
import { Children, isValidElement, type ReactNode } from "react";
import { Markdown as TanStackMarkdown, type MarkdownComponents } from "@tanstack/markdown/react";

import { cn } from "./cn";
import { CodeBlock } from "./code-block";
import { toCodeLanguage } from "./highlighter";

export interface MarkdownProps {
  source: string;
  /** "compact" for short notes in panels, "lesson" for long-form chapter text. */
  variant?: "compact" | "lesson";
  className?: string;
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(textOf).join("");
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textOf(node.props.children);
  }

  return "";
}

/** The fence language TanStack Markdown puts on the inner `<code class="language-x">`. */
function fenceOf(node: ReactNode): string | null {
  if (!isValidElement<{ className?: string }>(node)) {
    return null;
  }

  const match = /language-(\w+)/.exec(node.props.className ?? "");

  return match?.[1] ?? null;
}

interface InternalLinkProps {
  href: string;
  children: ReactNode;
}

/** Links inside Markdown that point into this app navigate without a full page load. */
function InternalLink({ href, children }: InternalLinkProps) {
  const navigate = useNavigate();

  return (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        void navigate({ href });
      }}
    >
      {children}
    </a>
  );
}

const COMPONENTS: MarkdownComponents = {
  a: ({ href, children }) => {
    if (href?.startsWith("/")) {
      return <InternalLink href={href}>{children}</InternalLink>;
    }

    return (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  },
  // Wide tables scroll on their own instead of widening the page on small screens.
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
  // Fenced code blocks get the same highlighting as every other code sample in the app.
  pre: ({ children }) => {
    const nodes = Children.toArray(children);
    const code = textOf(nodes).replace(/\n$/, "");
    const lang = toCodeLanguage(fenceOf(nodes[0] ?? null));

    return <CodeBlock code={code} lang={lang} className="my-5" />;
  },
};

export function Markdown({ source, variant = "compact", className }: MarkdownProps) {
  return (
    <div
      className={cn(
        variant === "lesson" ? "lesson" : "prose-step text-muted-foreground text-sm/relaxed",
        className,
      )}
    >
      <TanStackMarkdown components={COMPONENTS}>{source}</TanStackMarkdown>
    </div>
  );
}
