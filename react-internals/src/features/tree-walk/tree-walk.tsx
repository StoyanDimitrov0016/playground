import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type HotkeyChord,
} from "@tanstack/react-hotkeys";
import { ReactFlow, type NodeTypes } from "@xyflow/react";
import { Pause, Play, RotateCcw, StepBack, StepForward } from "lucide-react";
import { useRef } from "react";

import { FitOnChange } from "~/features/fiber-tree/fit-on-change";
import { Button } from "~/ui/button";

import { buildTreeWalkGraph, POINTER_COLORS } from "./tree-walk-graph";
import { useTreeWalk } from "./use-tree-walk";
import { WalkCaptions } from "./walk-captions-view";
import { WalkFiberNode } from "./walk-fiber-node";
import { WALK_STEPS, type PointerKind } from "./walk-steps";

const NODE_TYPES: NodeTypes = { walkFiber: WalkFiberNode };
const POINTERS: PointerKind[] = ["child", "sibling", "return"];

const KEYS = {
  play: "Space",
  back: "ArrowLeft",
  step: "ArrowRight",
  reset: "Home",
} satisfies Record<string, HotkeyChord>;

/**
 * The Fibers chapter's app as a fiber tree, drawn with React Flow, with React's walk over it:
 * begin on the way down, complete on the way up. The keys work once focus is inside the figure
 * (click or Tab to one of its buttons), so Space still scrolls the page everywhere else.
 */
export function TreeWalk() {
  const figureRef = useRef<HTMLElement | null>(null);
  const walk = useTreeWalk({ total: WALK_STEPS.length, interval: 1100 });
  const graph = buildTreeWalkGraph({
    rootId: "root",
    steps: WALK_STEPS,
    cursor: walk.cursor,
    shown: POINTERS,
  });
  const formatForDisplay = useFormatForDisplay();
  const formatForAria = useFormatForAria();
  const atStart = walk.cursor < 0;
  const atEnd = walk.cursor >= WALK_STEPS.length - 1;

  useHotkey(KEYS.play, walk.togglePlay, { target: figureRef });
  useHotkey(KEYS.back, walk.prev, { target: figureRef, enabled: !atStart });
  useHotkey(KEYS.step, walk.next, { target: figureRef, enabled: !atEnd });
  useHotkey(KEYS.reset, walk.reset, { target: figureRef, enabled: !atStart });

  return (
    // tabIndex -1: a click anywhere on the card focuses it, so its keys work; Tab skips it.
    <figure
      ref={figureRef}
      tabIndex={-1}
      aria-label="The fiber walk. Space plays or pauses, the arrow keys step, Home resets."
      className="border-line bg-panel focus-within:border-pkg-react/60 flex flex-col gap-3 rounded-xl border p-3 outline-none"
    >
      <div className="flex flex-wrap items-center gap-1">
        <Button
          size="xs"
          variant="default"
          onClick={walk.togglePlay}
          aria-keyshortcuts={formatForAria(KEYS.play)}
        >
          {walk.playing ? <Pause className="size-3" /> : <Play className="size-3" />}
          {walk.playing ? "Pause" : "Play"}
          <Key>{formatForDisplay(KEYS.play)}</Key>
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={walk.prev}
          disabled={atStart}
          aria-keyshortcuts={formatForAria(KEYS.back)}
        >
          <StepBack className="size-3" /> Back <Key>{formatForDisplay(KEYS.back)}</Key>
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={walk.next}
          disabled={atEnd}
          aria-keyshortcuts={formatForAria(KEYS.step)}
        >
          Step <StepForward className="size-3" /> <Key>{formatForDisplay(KEYS.step)}</Key>
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={walk.reset}
          disabled={atStart}
          aria-keyshortcuts={formatForAria(KEYS.reset)}
        >
          <RotateCcw className="size-3" /> Reset
        </Button>
        <span className="text-faint ml-auto font-mono text-xs">
          {atStart ? "not started" : `step ${walk.cursor + 1} of ${WALK_STEPS.length}`}
        </span>
      </div>

      <div className="fiber-canvas bg-surface border-line relative aspect-4/3 overflow-hidden rounded-lg border">
        <ReactFlow
          nodes={graph.nodes}
          edges={graph.edges}
          nodeTypes={NODE_TYPES}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
        >
          <FitOnChange shapeKey="tree-walk" />
        </ReactFlow>
        <ul className="bg-surface/80 absolute bottom-2 left-2 flex gap-3 rounded-md px-2 py-1 font-mono text-[11px]">
          {POINTERS.map((kind) => (
            <li key={kind} className="text-muted-foreground flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-0.5 w-3"
                style={{ background: POINTER_COLORS[kind] }}
              />
              {kind}
            </li>
          ))}
        </ul>
      </div>

      <WalkCaptions steps={WALK_STEPS} cursor={walk.cursor} />
    </figure>
  );
}

interface KeyProps {
  children: string;
}

function Key({ children }: KeyProps) {
  return (
    <kbd className="hidden rounded-sm border border-current/30 px-1 font-mono text-[10px] opacity-70 sm:inline">
      {children}
    </kbd>
  );
}
