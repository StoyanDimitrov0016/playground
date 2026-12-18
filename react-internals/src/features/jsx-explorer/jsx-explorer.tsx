import { ArrowDown } from "lucide-react";

import { CodeBlock } from "~/ui/code-block";
import { CodeEditor } from "~/ui/code-editor";
import { Panel } from "~/ui/panel";

import { DEFAULT_JSX, useJsxExplorer } from "./use-jsx-explorer";

/** Your JSX on top, what the compiler makes of it below: narrow enough to sit in the text. */
export function JsxExplorer() {
  const explorer = useJsxExplorer({ initialSource: DEFAULT_JSX });
  const cardCalls = explorer.calls.filter((call) => call.startsWith("log: Card")).length;

  return (
    <div className="flex flex-col items-stretch gap-2">
      <Panel title="You write" bodyClassName="p-0">
        <CodeEditor
          value={explorer.source}
          onChange={explorer.setSource}
          className="max-h-[60dvh]"
        />
      </Panel>
      <ArrowDown className="text-faint size-5 self-center" />
      <Panel title="The compiler turns it into">
        {explorer.compiled ? (
          <CodeBlock code={explorer.compiled.display} className="border-0 bg-transparent p-0" />
        ) : null}
        {explorer.error ? (
          <p className="mt-2 font-mono text-xs text-red-300">{explorer.error}</p>
        ) : null}
      </Panel>
      <p className="text-muted-foreground mt-1 text-center text-sm">
        <code className="text-pkg-react">Card</code> was called{" "}
        <b className="text-ink">{cardCalls === 1 ? "once" : `${cardCalls} times`}</b> while this
        code ran.
      </p>
    </div>
  );
}
