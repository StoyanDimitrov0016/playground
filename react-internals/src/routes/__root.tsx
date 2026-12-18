import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppDevtools } from "~/features/shell/app-devtools";
import { AppSidebar } from "~/features/shell/app-sidebar";
import { AppTopBar } from "~/features/shell/app-top-bar";
import appCss from "~/styles/app.css?url";
import { SidebarInset, SidebarProvider } from "~/ui/sidebar";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Inside React: a visual guide to the render cycle" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  // The document lives in the shell, so a root-level error or 404 still renders inside <html>.
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <SidebarProvider>
      <AppSidebar />
      {/* min-w-0: a long line in a code block scrolls inside it instead of widening the page. */}
      <SidebarInset className="min-w-0">
        <AppTopBar />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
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
        <AppDevtools />
        <Scripts />
      </body>
    </html>
  );
}
