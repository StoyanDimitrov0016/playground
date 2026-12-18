"use no memo";
// The React Compiler would memoize these components and hide the re-renders the demo shows.

import { createContext, memo, use, useContext, useId, useMemo, useState } from "react";

import { DemoBox } from "~/features/render-flash/render-flash";
import { Button } from "~/ui/button";
import { ResetButton } from "~/ui/reset-button";
import { Switch } from "~/ui/switch";

type Theme = "light" | "dark";

interface ThemeValue {
  theme: Theme;
}

const ThemeContext = createContext<ThemeValue>({ theme: "light" });

function ThemedLabel() {
  const { theme } = useContext(ThemeContext);

  return <DemoBox name="ThemedLabel" detail={`useContext → "${theme}"`} />;
}

function StatusBar() {
  const { theme } = use(ThemeContext);

  return <DemoBox name="StatusBar" detail={`use → "${theme}"`} />;
}

function Sidebar() {
  return <DemoBox name="Sidebar" detail="does not read the theme" />;
}

function Content() {
  return (
    <DemoBox name="Content" detail="does not read the theme">
      <ThemedLabel />
    </DemoBox>
  );
}

/** No props, so after the first render memo always skips it. */
const Layout = memo(function Layout() {
  return (
    <DemoBox name="Layout" detail="memo, no props">
      <Sidebar />
      <Content />
      <StatusBar />
    </DemoBox>
  );
});

/** An App that provides a theme above a memoized Layout: who renders when the value changes? */
/** Reset remounts the figure, so the render counts start again at 1. */
export function ContextDemo() {
  const [run, setRun] = useState(0);

  return <ContextFigure key={run} onReset={() => setRun((value) => value + 1)} />;
}

interface ContextFigureProps {
  onReset: () => void;
}

function ContextFigure({ onReset }: ContextFigureProps) {
  const [theme, setTheme] = useState<Theme>("light");
  const [, setRenders] = useState(0);
  const [freshObject, setFreshObject] = useState(false);
  const freshId = useId();
  const stableValue = useMemo(() => ({ theme }), [theme]);
  const value = freshObject ? { theme } : stableValue;
  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="xs" variant="default" onClick={() => setTheme(nextTheme)}>
          setTheme("{nextTheme}")
        </Button>
        <Button size="xs" variant="outline" onClick={() => setRenders((renders) => renders + 1)}>
          re-render App
        </Button>
        <label
          htmlFor={freshId}
          className="text-muted-foreground flex items-center gap-2 text-sm sm:ml-auto"
        >
          <Switch id={freshId} checked={freshObject} onCheckedChange={setFreshObject} />a new value
          object every render
        </label>
        <ResetButton onClick={onReset} />
      </div>

      <DemoBox name="App" detail={`theme = "${theme}"`}>
        <div className="border-pkg-react/50 flex flex-col gap-2 rounded-lg border border-dashed p-2">
          <p className="text-pkg-react font-mono text-xs">
            {freshObject
              ? "<ThemeContext value={{ theme }}>"
              : "<ThemeContext value={useMemo(() => ({ theme }), [theme])}>"}
          </p>
          {/* oxlint-disable-next-line react/jsx-no-constructed-context-values -- the demo's point */}
          <ThemeContext value={value}>
            <Layout />
          </ThemeContext>
        </div>
      </DemoBox>

      <figcaption className="text-faint text-sm">
        A highlight means React called that component again. The dashed box is the provider.
      </figcaption>
    </figure>
  );
}
