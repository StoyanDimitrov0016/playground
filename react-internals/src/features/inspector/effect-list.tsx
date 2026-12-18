import type { EffectSnapshot } from "~/engine";
import { cn } from "~/ui/cn";

export interface EffectListProps {
  effects: EffectSnapshot[];
}

/** `fiber.updateQueue.lastEffect`: a circular list of Effect objects, one per effect hook. */
export function EffectList({ effects }: EffectListProps) {
  if (effects.length === 0) {
    return <p className="text-faint font-mono text-[11px]">updateQueue = null</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {effects.map((effect) => (
        <li
          key={effect.hookIndex}
          className="bg-panel-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md px-2 py-1 font-mono text-[11px]"
        >
          <span className="text-faint">hook #{effect.hookIndex}</span>
          <span className="text-pkg-react">{effect.kind === "layout" ? "Layout" : "Passive"}</span>
          <span
            className={cn(
              "rounded-sm px-1",
              effect.hasEffect
                ? "bg-pkg-reconciler/20 text-pkg-reconciler"
                : "text-faint line-through",
            )}
            title="HookHasEffect: will this effect run in the next commit?"
          >
            HasEffect
          </span>
          <span className="text-muted-foreground">deps {effect.deps ?? "none"}</span>
          <span className="text-faint">destroy: {effect.hasDestroy ? "ƒ" : "null"}</span>
        </li>
      ))}
      <li className="text-faint pl-2 font-mono text-[10px]">
        ↺ lastEffect.next is the first effect
      </li>
    </ul>
  );
}
