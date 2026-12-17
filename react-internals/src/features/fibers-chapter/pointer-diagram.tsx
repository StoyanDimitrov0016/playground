import { useState } from "react";

import { cn } from "~/ui/cn";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

type PointerKind = "child" | "sibling" | "return";

interface DiagramNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

interface DiagramEdge {
  from: string;
  to: string;
  kind: PointerKind;
}

const NODES: DiagramNode[] = [
  { id: "app", label: "App", x: 200, y: 20 },
  { id: "main", label: "<main>", x: 200, y: 100 },
  { id: "h1", label: "<h1>", x: 80, y: 190 },
  { id: "counter", label: "Counter", x: 320, y: 190 },
  { id: "button", label: "<button>", x: 320, y: 280 },
];

const EDGES: DiagramEdge[] = [
  { from: "app", to: "main", kind: "child" },
  { from: "main", to: "h1", kind: "child" },
  { from: "h1", to: "counter", kind: "sibling" },
  { from: "counter", to: "button", kind: "child" },
  { from: "main", to: "app", kind: "return" },
  { from: "h1", to: "main", kind: "return" },
  { from: "counter", to: "main", kind: "return" },
  { from: "button", to: "counter", kind: "return" },
];

const KIND_STYLE: Record<PointerKind, string> = {
  child: "stroke-pkg-reconciler",
  sibling: "stroke-pkg-scheduler",
  return: "stroke-pkg-browser",
};

const NODE_W = 96;
const NODE_H = 36;

function nodeById(id: string): DiagramNode {
  const node = NODES.find((item) => item.id === id);

  if (!node) {
    throw new Error(`Unknown node ${id}`);
  }

  return node;
}

function edgePath(edge: DiagramEdge): string {
  const from = nodeById(edge.from);
  const to = nodeById(edge.to);

  if (edge.kind === "sibling") {
    return `M ${from.x + NODE_W} ${from.y + NODE_H / 2} L ${to.x} ${to.y + NODE_H / 2}`;
  }

  const offset = edge.kind === "return" ? 14 : -14;
  const x1 = from.x + NODE_W / 2 + offset;
  const x2 = to.x + NODE_W / 2 + offset;
  const y1 = edge.kind === "return" ? from.y : from.y + NODE_H;
  const y2 = edge.kind === "return" ? to.y + NODE_H : to.y;

  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

/** The fiber tree is not a list of children: it is three kinds of single pointers. */
export function PointerDiagram() {
  const [shown, setShown] = useState<PointerKind[]>(["child", "sibling", "return"]);

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-4">
      <ToggleGroup
        type="multiple"
        value={shown}
        onValueChange={(next) => setShown(next as PointerKind[])}
        aria-label="Pointers to show"
        className="flex gap-1.5"
      >
        {(["child", "sibling", "return"] as const).map((kind) => (
          <ToggleGroupItem key={kind} value={kind} className="font-mono text-xs">
            .{kind}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <svg viewBox="0 0 460 330" className="w-full max-w-xl">
        <defs>
          {(["child", "sibling", "return"] as const).map((kind) => (
            <marker
              key={kind}
              id={`arrow-${kind}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className={cn(KIND_STYLE[kind], "fill-current")} />
            </marker>
          ))}
        </defs>
        {EDGES.filter((edge) => shown.includes(edge.kind)).map((edge) => (
          <path
            key={`${edge.from}-${edge.kind}`}
            d={edgePath(edge)}
            className={cn("fill-none", KIND_STYLE[edge.kind])}
            strokeWidth={1.75}
            strokeDasharray={edge.kind === "return" ? "4 3" : "none"}
            markerEnd={`url(#arrow-${edge.kind})`}
          />
        ))}
        {NODES.map((node) => (
          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
            <rect width={NODE_W} height={NODE_H} rx={8} className="fill-panel-2 stroke-line" />
            <text
              x={NODE_W / 2}
              y={NODE_H / 2 + 4}
              textAnchor="middle"
              className="fill-ink font-mono text-[12px]"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="text-muted text-xs">
        <code className="text-pkg-reconciler">child</code> points to the first child only,{" "}
        <code className="text-pkg-scheduler">sibling</code> chains the rest, and{" "}
        <code className="text-pkg-browser">return</code> goes back up. With these three pointers the
        work loop walks the tree depth-first <b className="text-ink">without recursion</b>, so it
        can stop after any fiber and resume later.
      </figcaption>
    </figure>
  );
}
