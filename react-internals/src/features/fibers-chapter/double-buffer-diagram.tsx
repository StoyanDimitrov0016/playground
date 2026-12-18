import { motion } from "motion/react";
import { useState } from "react";

import { Button } from "~/ui/button";
import { cn } from "~/ui/cn";

type Stage = "idle" | "rendering" | "committed";

const BUTTON_LABELS: Array<{ stage: Stage; label: string }> = [
  { stage: "idle", label: "setState → render" },
  { stage: "rendering", label: "commit" },
  { stage: "committed", label: "done, again" },
];

interface RoleOfOptions {
  isCurrent: boolean;
  isWorkInProgress: boolean;
}

/** What a tree is right now: the one on screen, the one being built, or the spare. */
function roleOf({ isCurrent, isWorkInProgress }: RoleOfOptions): string {
  if (isWorkInProgress) {
    return "work-in-progress";
  }

  return isCurrent ? "current" : "alternate";
}

const STAGE_TEXT: Record<Stage, string> = {
  idle: "Tree A is on screen. Tree B is the alternate from a previous render, or does not exist yet.",
  rendering:
    "setState → render. React builds the new version in tree B by recycling each fiber's alternate. The screen still shows A.",
  committed:
    "Commit ends with one assignment: root.current = B. B is now on screen, and A becomes the alternate that the next render will recycle.",
};

interface TreeBoxProps {
  name: string;
  role: string;
  highlighted: boolean;
}

function TreeBox({ name, role, highlighted }: TreeBoxProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center gap-1 rounded-xl border p-4 text-center transition-colors",
        highlighted ? "border-pkg-reconciler bg-pkg-reconciler/10" : "border-line bg-panel-2",
      )}
    >
      <span className="text-ink font-mono text-sm">HostRoot {name}</span>
      <span className="text-muted-foreground text-xs">{role}</span>
      <span className="text-faint mt-1 font-mono text-[11px]">App · main · …</span>
    </div>
  );
}

/** Two trees, one pointer. Step through a render to see who is current. */
export function DoubleBufferDiagram() {
  const [stage, setStage] = useState<Stage>("idle");
  const [currentIsA, setCurrentIsA] = useState(true);

  const advance = (): void => {
    if (stage === "idle") {
      setStage("rendering");

      return;
    }

    if (stage === "rendering") {
      setStage("committed");
      setCurrentIsA(!currentIsA);

      return;
    }

    setStage("idle");
  };

  return (
    <figure className="border-line bg-panel flex flex-col gap-4 rounded-xl border p-4">
      <div className="relative flex flex-col items-center gap-6">
        <div className="border-pkg-dom/40 bg-pkg-dom/10 text-pkg-dom rounded-lg border px-3 py-1.5 font-mono text-xs">
          FiberRoot (the container)
        </div>
        {/* Each tree has a slot for the pointer; Motion slides it between the slots. */}
        <div className="grid w-full max-w-md grid-cols-2 gap-6 sm:gap-16">
          {(["A", "B"] as const).map((name) => {
            const isCurrent = (name === "A") === currentIsA;
            const isWorkInProgress = stage === "rendering" && !isCurrent;

            return (
              <div key={name} className="flex flex-col items-center gap-2">
                <div className="flex h-4 items-center">
                  {isCurrent ? (
                    <motion.span
                      layoutId="root-current"
                      className="text-pkg-reconciler font-mono text-[11px]"
                      transition={{ type: "spring", stiffness: 200, damping: 20 }}
                    >
                      root.current ↓
                    </motion.span>
                  ) : null}
                </div>
                <TreeBox
                  name={name}
                  role={roleOf({ isCurrent, isWorkInProgress })}
                  highlighted={isWorkInProgress}
                />
              </div>
            );
          })}
        </div>
        <div className="text-faint font-mono text-[11px]">
          A.alternate === B · B.alternate === A
        </div>
      </div>
      {/* Fixed height: the three captions differ in length, and the page must not jump. */}
      <div className="flex min-h-16 items-center gap-3">
        {/* All three labels share one cell, so the button is as wide as the longest one. */}
        <Button
          size="xs"
          variant="default"
          className="grid shrink-0 justify-items-center"
          onClick={advance}
        >
          {BUTTON_LABELS.map((item) => (
            <span
              key={item.stage}
              aria-hidden={item.stage !== stage}
              className={cn("col-start-1 row-start-1", item.stage !== stage && "invisible")}
            >
              {item.label}
            </span>
          ))}
        </Button>
        <figcaption className="text-muted-foreground text-sm">{STAGE_TEXT[stage]}</figcaption>
      </div>
    </figure>
  );
}
