import babel from "@rolldown/plugin-babel";
import { devtools } from "@tanstack/devtools-vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // React DOM only changes when React is upgraded. In its own chunk it stays cached
          // across deploys, and the entry chunk holds the app's own code.
          groups: [{ name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }],
        },
      },
      onLog(level, log, handler) {
        // The React Compiler reads "use no memo" before bundling, so the bundler dropping the
        // line changes nothing: the opted-out components ship without memo caches. Other
        // directives still warn.
        if (log.code === "MODULE_LEVEL_DIRECTIVE" && log.message.includes('"use no memo"')) {
          return;
        }

        handler(level, log);
      },
    },
  },
  plugins: [
    // Must come first. It also strips the devtools out of production builds.
    devtools(),
    tailwindcss(),
    tanstackStart(),
    // Builds the server for the host: Vercel detects it, and locally it writes .output/.
    nitro(),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
});
