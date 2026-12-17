import { useState } from "react";

import { Fragment, jsx } from "~/engine/element";
import { compileJsx, type CompileResult } from "~/sandbox/compile";
import { evaluateModule } from "~/sandbox/evaluate";

import { toElementTree, type ElementNode } from "./element-tree";

export const DEFAULT_JSX = `function Card({ title, children }) {
  log("Card was called");

  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export default (
  <Card title="Hello" key="first">
    <p className="lead">Some text</p>
    {2 + 2}
    <button onClick={() => alert("hi")}>Click</button>
  </Card>
);
`;

export interface UseJsxExplorerOptions {
  initialSource: string;
}

export interface JsxExplorer {
  source: string;
  setSource: (value: string) => void;
  compiled: CompileResult | null;
  tree: ElementNode[];
  calls: string[];
  error: string | null;
}

/** Compiles and evaluates the source on every edit; everything is derived during render. */
export function useJsxExplorer({ initialSource }: UseJsxExplorerOptions): JsxExplorer {
  const [source, setSource] = useState(initialSource);
  const outcome = compileJsx(source);

  if (!outcome.ok) {
    return { source, setSource, compiled: null, tree: [], calls: [], error: outcome.error };
  }

  const calls: string[] = [];
  const runtime = {
    jsx: (...args: Parameters<typeof jsx>) => {
      calls.push(`jsx(${typeof args[0] === "string" ? `"${args[0]}"` : args[0].name}, …)`);

      return jsx(...args);
    },
    Fragment,
  };
  const evaluated = evaluateModule(
    outcome.result.runnable,
    { "react/jsx-runtime": { ...runtime, jsxs: runtime.jsx } },
    {
      log: (...values) => calls.push(`log: ${values.join(" ")}`),
      setTimeout: () => {},
    },
  );

  if (!evaluated.ok) {
    return { source, setSource, compiled: outcome.result, tree: [], calls, error: evaluated.error };
  }

  return {
    source,
    setSource,
    compiled: outcome.result,
    tree: toElementTree(evaluated.exports.default),
    calls,
    error: null,
  };
}
