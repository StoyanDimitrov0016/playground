import { motion } from "motion/react";
import { useState } from "react";

import { Button } from "~/ui/button";
import { cn } from "~/ui/cn";

type Stage = "idle" | "rendering" | "committed";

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
        "flex w-44 flex-col items-center gap-1 rounded-xl border p-4 transition-colors",
        highlighted ? "border-pkg-reconciler bg-pkg-reconciler/10" : "border-line bg-panel-2",
      )}
    >
      <span className="text-ink font-mono text-sm">HostRoot {name}</span>
      <span className="text-muted text-xs">{role}</span>
      <span className="text-faint mt-1 font-mono text-[11px]">App · main · …</span>
    </div>
  );
}

/** Two trees, one pointer. Step through a render to see who is current. */
export function DoubleBufferDiagram() {
  const [stage, setStage] = useState<Stage>("idle");
  const [currentIsA, setCurrentIsA] = useState(true);
  const left = currentIsA ? "current" : "alternate";
  const right = currentIsA ? "alternate" : "current";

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
        <motion.div
          className="text-pkg-reconciler font-mono text-[11px]"
          animate={{ x: currentIsA ? -110 : 110 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
        >
          root.current ↓
        </motion.div>
        <div className="flex gap-16">
          <TreeBox
            name="A"
            role={stage === "rendering" && !currentIsA ? "work-in-progress" : left}
            highlighted={stage === "rendering" && !currentIsA}
          />
          <TreeBox
            name="B"
            role={stage === "rendering" && currentIsA ? "work-in-progress" : right}
            highlighted={stage === "rendering" && currentIsA}
          />
        </div>
        <div className="text-faint font-mono text-[11px]">
          A.alternate === B · B.alternate === A
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="solid" onClick={advance}>
          {stage === "idle" ? "setState → render" : null}
          {stage === "rendering" ? "commit" : null}
          {stage === "committed" ? "done, again" : null}
        </Button>
        <figcaption className="text-muted text-sm">{STAGE_TEXT[stage]}</figcaption>
      </div>
    </figure>
  );
}
