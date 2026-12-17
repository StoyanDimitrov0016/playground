import { cn } from "~/ui/cn";

import type { ElementNode } from "./element-tree";

export interface ElementViewProps {
  node: ElementNode;
}

/** One element object, drawn the way it sits in memory: type, key, props, children. */
export function ElementView({ node }: ElementViewProps) {
  if (node.kind === "text") {
    return (
      <div className="text-pkg-scheduler font-mono text-[12px]">
        {JSON.stringify(node.value)} <span className="text-faint">· string child</span>
      </div>
    );
  }

  if (node.kind === "empty") {
    return <div className="text-faint font-mono text-[12px]">{node.value}</div>;
  }

  return (
    <div className="border-line bg-panel-2 rounded-lg border p-2.5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-[12px]">
        <span className="text-faint">$$typeof: react.element</span>
        <span>
          <span className="text-faint">type: </span>
          <span className={cn(node.isComponent ? "text-pkg-react" : "text-pkg-dom")}>
            {node.isComponent ? `ƒ ${node.typeName}` : `"${node.typeName}"`}
          </span>
        </span>
        <span>
          <span className="text-faint">key: </span>
          <span className="text-ink">{node.key ? `"${node.key}"` : "null"}</span>
        </span>
      </div>
      {node.props.length > 0 ? (
        <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-2 font-mono text-[11.5px]">
          {node.props.map((prop) => (
            <div key={prop.name} className="contents">
              <dt className="text-pkg-reconciler">{prop.name}</dt>
              <dd className="text-muted truncate">{prop.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {node.children.length > 0 ? (
        <div className="border-line mt-2 border-l pl-3">
          <div className="text-faint mb-1 font-mono text-[11px]">props.children</div>
          <ol className="flex flex-col gap-1.5">
            {node.children.map((child) => (
              <li key={child.id}>
                <ElementView node={child} />
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
