import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppHeader } from "~/features/shell/app-header";
import appCss from "~/styles/app.css?url";
import { ArticleColumn, ArticlePage } from "~/ui/article";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Inside React: a visual guide to the render cycle" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <ArticlePage>
      <ArticleColumn className="text-muted">
        This page is not part of the cycle. Use the map above.
      </ArticleColumn>
    </ArticlePage>
  );
}

function RootComponent() {
  return (
    <RootDocument>
      <AppHeader />
      <Outlet />
    </RootDocument>
  );
}

interface RootDocumentProps {
  children: ReactNode;
}

function RootDocument({ children }: RootDocumentProps) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-dvh">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
