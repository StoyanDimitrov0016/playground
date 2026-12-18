import { ArrowDown, ArrowRight } from "lucide-react";
import { Fragment } from "react";

import { cn } from "~/ui/cn";

export interface ListNode {
  /** Small label above the box, such as "#0 useState". */
  caption: string;
  /** Field name and value pairs shown inside the box; `next` is drawn for you. */
  fields: Array<[string, string]>;
}

export interface LinkedListFigureProps {
  /** What points at the first node, such as "fiber.memoizedState". */
  head: string;
  nodes: ListNode[];
  /** "row" for short lists, "column" when the boxes are too wide to sit side by side. */
  direction?: "row" | "column";
  className?: string;
}

/**
 * head → [node | next] → [node | next] → null. Each box is one object; the arrow is the
 * object's `next` field holding a reference to the following object.
 */
export function LinkedListFigure({
  head,
  nodes,
  direction = "row",
  className,
}: LinkedListFigureProps) {
  const column = direction === "column";

  return (
    <div
      className={cn(
        "flex gap-1.5",
        column ? "flex-col items-start" : "items-center overflow-x-auto pb-1",
        className,
      )}
    >
      <span className="text-pkg-reconciler shrink-0 font-mono text-[11px]">{head}</span>
      <Arrow down={column} />
      {nodes.map((node, index) => (
        <Fragment key={node.caption}>
          <NodeBox node={node} last={index === nodes.length - 1} />
          {index < nodes.length - 1 ? <Arrow down={column} /> : null}
        </Fragment>
      ))}
    </div>
  );
}

interface ArrowProps {
  down: boolean;
}

function Arrow({ down }: ArrowProps) {
  const Icon = down ? ArrowDown : ArrowRight;

  return <Icon className={cn("text-pkg-reconciler size-4 shrink-0", down && "ml-6")} />;
}

interface NodeBoxProps {
  node: ListNode;
  last: boolean;
}

function NodeBox({ node, last }: NodeBoxProps) {
  return (
    <div className="border-line bg-panel-2 shrink-0 rounded-lg border">
      <p className="text-pkg-react border-line border-b px-2.5 py-1 font-mono text-[11px]">
        {node.caption}
      </p>
      <dl className="grid grid-cols-[auto_auto] gap-x-2 px-2.5 py-1.5 font-mono text-[11px]">
        {node.fields.map(([name, value]) => (
          <Fragment key={name}>
            <dt className="text-faint">{name}</dt>
            <dd className="text-ink">{value}</dd>
          </Fragment>
        ))}
        <dt className="text-faint">next</dt>
        <dd className={last ? "text-faint" : "text-pkg-reconciler"}>{last ? "null" : "●→"}</dd>
      </dl>
    </div>
  );
}
