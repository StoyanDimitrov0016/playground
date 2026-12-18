"use no memo";
// The React Compiler would memoize the slow list and change what the demo measures.

import {
  memo,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ChangeEvent,
} from "react";

import { cn } from "~/ui/cn";
import { IsolatedRoot } from "~/ui/isolated-root";
import { ResetButton } from "~/ui/reset-button";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

type Mode = "plain" | "transition";

const ITEM_COUNT = 150;
const ITEM_COST_MS = 1.2;
const KEPT_KEYSTROKES = 12;
const ITEM_IDS = Array.from({ length: ITEM_COUNT }, (_, index) => index);

/** Burns time on purpose: each item stands in for a component that is slow to render. */
function spin(milliseconds: number) {
  const end = performance.now() + milliseconds;

  while (performance.now() < end) {
    // busy
  }
}

interface SlowItemProps {
  query: string;
}

/** A small block whose shade follows the query, so you can see the list catch up. */
function SlowItem({ query }: SlowItemProps) {
  spin(ITEM_COST_MS);

  return (
    <li
      className="bg-muted-foreground h-2 rounded-xs"
      style={{ opacity: 0.15 + ((query.length * 7) % 10) / 20 }}
    />
  );
}

interface SlowListProps {
  query: string;
}

/** One fiber per item, so a transition can yield between any two of them. */
const SlowList = memo(function SlowList({ query }: SlowListProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-sm">
        list for <span className="text-ink font-mono">&quot;{query}&quot;</span>
      </p>
      <ul className="grid grid-cols-15 gap-1 sm:grid-cols-30">
        {ITEM_IDS.map((index) => (
          <SlowItem key={index} query={query} />
        ))}
      </ul>
    </div>
  );
});

interface LagLog {
  push: (lag: number) => void;
  clear: () => void;
  subscribe: (onChange: () => void) => () => void;
  read: () => number[];
}

function createLagLog(): LagLog {
  let lags: number[] = [];
  const listeners = new Set<() => void>();

  return {
    push: (lag) => {
      lags = [...lags, lag].slice(-KEPT_KEYSTROKES);
      for (const listener of listeners) {
        listener();
      }
    },
    clear: () => {
      lags = [];
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (onChange) => {
      listeners.add(onChange);

      return () => listeners.delete(onChange);
    },
    read: () => lags,
  };
}

const NO_LAGS: number[] = [];

interface LagBarsProps {
  log: LagLog;
}

/** One bar per keystroke: how long it took for the typed letter to reach the screen. */
function LagBars({ log }: LagBarsProps) {
  const lags = useSyncExternalStore(log.subscribe, log.read, () => NO_LAGS);
  const last = lags.at(-1) ?? null;

  return (
    <div className="flex items-end gap-3">
      <div className="flex h-12 flex-1 items-end gap-1" aria-hidden>
        {lags.map((lag, index) => (
          <span
            // Bars only ever shift left; position is the identity here.
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            className={cn(
              "w-3 rounded-t-sm",
              lag > 50 ? "bg-destructive" : "bg-muted-foreground/60",
            )}
            style={{ height: `${Math.max(6, Math.min(100, (lag / 250) * 100))}%` }}
          />
        ))}
      </div>
      <p className="text-muted-foreground w-44 text-right text-sm">
        {last === null ? (
          "Type to measure."
        ) : (
          <>
            last keystroke: <span className="text-ink font-mono">{Math.round(last)} ms</span>
          </>
        )}
      </p>
    </div>
  );
}

/**
 * A text box over a slow list: does the typing stay smooth? It runs in a root of its own:
 * the app's StrictMode renders every component twice in development, which would double the
 * lag it measures.
 */
export function TypingLagDemo() {
  return (
    <IsolatedRoot className="min-h-80">
      <TypingLagFigure />
    </IsolatedRoot>
  );
}

function TypingLagFigure() {
  const [mode, setMode] = useState<Mode>("plain");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [log] = useState(createLagLog);
  const keyTime = useRef<number | null>(null);
  const inputId = useId();

  // Runs after every commit. The first commit after a keystroke is the one that shows the letter.
  useLayoutEffect(() => {
    if (keyTime.current === null) {
      return;
    }

    log.push(performance.now() - keyTime.current);
    keyTime.current = null;
  });

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;

    keyTime.current = performance.now();
    setText(next);

    if (mode === "plain") {
      setQuery(next);
    } else {
      startTransition(() => {
        setQuery(next);
      });
    }
  };

  const reset = () => {
    keyTime.current = null;
    setText("");
    setQuery("");
    log.clear();
  };

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[mode]}
          onValueChange={([next]) => {
            if (next === "plain" || next === "transition") {
              setMode(next);
            }
          }}
          aria-label="How the list update is made"
        >
          <ToggleGroupItem value="plain">setQuery(text)</ToggleGroupItem>
          <ToggleGroupItem value="transition">startTransition(…)</ToggleGroupItem>
        </ToggleGroup>
        <ResetButton onClick={reset} className="ml-auto" />
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor={inputId} className="sr-only">
          Type here
        </label>
        <input
          id={inputId}
          value={text}
          onChange={onChange}
          placeholder="Type quickly here…"
          autoComplete="off"
          className="border-line bg-surface text-ink focus-visible:border-pkg-react flex-1 rounded-md border px-3 py-1.5 font-mono text-sm outline-none"
        />
        <span
          className={cn(
            "font-mono text-xs transition-opacity",
            isPending ? "text-muted-foreground opacity-100" : "opacity-0",
          )}
        >
          isPending
        </span>
      </div>

      <LagBars log={log} />
      {/* Dimmed out here, not inside the list: an isPending prop would defeat its memo. */}
      <div className={cn("transition-opacity", isPending && "opacity-40")}>
        <SlowList query={query} />
      </div>

      <figcaption className="text-faint text-sm">
        The list takes about {Math.round(ITEM_COUNT * ITEM_COST_MS)} ms to render. Bars over 50 ms
        are keystrokes you would feel.
      </figcaption>
    </figure>
  );
}
