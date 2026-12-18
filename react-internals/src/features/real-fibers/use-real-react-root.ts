import { createElement, useEffect, useMemo, useState, type RefObject } from "react";
import * as React from "react";
import { createRoot } from "react-dom/client";
import * as JsxRuntime from "react/jsx-runtime";

import { compileJsx } from "~/sandbox/compile";
import { evaluateModule, formatLogValues } from "~/sandbox/evaluate";

import { readRealTree, type RealTree } from "./read-real-fibers";

export interface UseRealReactRootOptions {
  source: string;
  containerRef: RefObject<HTMLDivElement | null>;
}

export interface RealReactRoot {
  tree: RealTree | null;
  logs: string[];
  error: string | null;
}

type LoadedModule = { ok: true; App: () => unknown } | { ok: false; error: string };

const POLL_MS = 700;

function loadModule(source: string, onLog: (line: string) => void): LoadedModule {
  const compiled = compileJsx(source);

  if (!compiled.ok) {
    return { ok: false, error: compiled.error };
  }

  const evaluated = evaluateModule(
    compiled.result.runnable,
    { react: React, "react/jsx-runtime": JsxRuntime },
    {
      log: (...values) => onLog(formatLogValues(values)),
      setTimeout: (callback, delay) => {
        globalThis.setTimeout(callback, delay ?? 0);
      },
    },
  );

  if (!evaluated.ok) {
    return { ok: false, error: evaluated.error };
  }

  const App = evaluated.exports.default;

  if (typeof App !== "function") {
    return { ok: false, error: "Add `export default function App()`." };
  }

  return { ok: true, App: App as () => unknown };
}

/** Mounts the sandbox code with the REAL react-dom and keeps reading its fiber tree. */
export function useRealReactRoot({ source, containerRef }: UseRealReactRootOptions): RealReactRoot {
  const [tree, setTree] = useState<RealTree | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const loaded = useMemo(
    () => loadModule(source, (line) => setLogs((current) => [...current.slice(-30), line])),
    [source],
  );

  useEffect(() => {
    const container = containerRef.current;

    if (!container || !loaded.ok) {
      return;
    }

    const host = document.createElement("div");

    container.append(host);

    const root = createRoot(host);
    const read = (): void => setTree(readRealTree(host));
    const observer = new MutationObserver(read);
    const interval = setInterval(read, POLL_MS);

    root.render(createElement(loaded.App as () => null));
    observer.observe(host, { subtree: true, childList: true, characterData: true });
    requestAnimationFrame(read);

    return () => {
      observer.disconnect();
      clearInterval(interval);
      // The cleanup runs while the page's own React is rendering; unmounting another root
      // synchronously from there is not allowed, so wait for that render to finish.
      queueMicrotask(() => {
        root.unmount();
        host.remove();
      });
    };
  }, [containerRef, loaded]);

  return { tree, logs, error: loaded.ok ? null : loaded.error };
}
