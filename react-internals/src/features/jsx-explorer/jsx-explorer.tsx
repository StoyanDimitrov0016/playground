import { ArrowRight } from "lucide-react";

import { CodeBlock } from "~/ui/code-block";
import { CodeEditor } from "~/ui/code-editor";
import { Panel } from "~/ui/panel";

import { ElementView } from "./element-view";
import { DEFAULT_JSX, useJsxExplorer } from "./use-jsx-explorer";

export function JsxExplorer() {
  const explorer = useJsxExplorer({ initialSource: DEFAULT_JSX });
  const cardCalls = explorer.calls.filter((call) => call.startsWith("log: Card")).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Panel title="You write" bodyClassName="p-0">
          <CodeEditor value={explorer.source} onChange={explorer.setSource} className="h-96" />
        </Panel>
        <ArrowRight className="text-faint hidden size-5 self-center lg:block" />
        <Panel title="The compiler turns it into">
          {explorer.compiled ? (
            <CodeBlock code={explorer.compiled.display} className="border-0 bg-transparent p-0" />
          ) : null}
          {explorer.error ? (
            <p className="mt-2 font-mono text-xs text-red-300">{explorer.error}</p>
          ) : null}
        </Panel>
        <ArrowRight className="text-faint hidden size-5 self-center lg:block" />
        <Panel title="Running it gives you">
          <div className="flex flex-col gap-3">
            {explorer.tree.map((node) => (
              <ElementView key={node.id} node={node} />
            ))}
          </div>
        </Panel>
      </div>
      <p className="text-muted text-center">
        <code className="text-pkg-react">Card</code> was called{" "}
        <b className="text-ink">{cardCalls === 1 ? "once" : `${cardCalls} times`}</b>. Building
        elements never runs your components.
      </p>
    </div>
  );
}
