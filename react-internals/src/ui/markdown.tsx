import { useNavigate } from "@tanstack/react-router";
import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";

import { cn } from "./cn";
import { CodeBlock } from "./code-block";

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

const COMPONENTS: Components = {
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
  // Fenced code blocks get the same highlighting as every other code sample in the app.
  pre: ({ children }) => {
    const code = textOf(Children.toArray(children)).replace(/\n$/, "");

    return <CodeBlock code={code} className="my-5" />;
  },
};

export function Markdown({ source, variant = "compact", className }: MarkdownProps) {
  return (
    <div
      className={cn(
        variant === "lesson" ? "lesson" : "prose-step text-muted text-sm/relaxed",
        className,
      )}
    >
      <ReactMarkdown components={COMPONENTS}>{source}</ReactMarkdown>
    </div>
  );
}
