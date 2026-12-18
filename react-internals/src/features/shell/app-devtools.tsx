import { TanStackDevtools } from "@tanstack/react-devtools";
import { hotkeysDevtoolsPlugin } from "@tanstack/react-hotkeys-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

/**
 * TanStack's devtools panel, with the Router and Hotkeys panels. Development only: the
 * devtools Vite plugin removes it from production builds.
 */
export function AppDevtools() {
  return (
    <TanStackDevtools
      config={{ position: "bottom-right" }}
      plugins={[
        { name: "TanStack Router", render: <TanStackRouterDevtoolsPanel /> },
        hotkeysDevtoolsPlugin(),
      ]}
    />
  );
}
