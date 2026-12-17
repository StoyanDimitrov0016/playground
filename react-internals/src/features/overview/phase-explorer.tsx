import { motion } from "motion/react";
import { useState } from "react";

import { PACKAGE_ORDER, PACKAGES } from "~/content/packages";
import { PHASES, type PipelinePhase } from "~/content/phases";
import { PhaseTrack } from "~/features/phases/phase-track";
import { cn } from "~/ui/cn";

/** Pick a phase on the track; see in one sentence what happens and who does it. */
export function PhaseExplorer() {
  const [selected, setSelected] = useState<PipelinePhase>("trigger");
  const phase = PHASES.find((item) => item.id === selected) ?? PHASES[0];

  if (!phase) {
    return null;
  }

  const workers = PACKAGE_ORDER.map((pkg) => ({
    meta: PACKAGES[pkg],
    functions: phase.functions.filter((item) => item.pkg === pkg).map((item) => item.fn),
  })).filter((worker) => worker.functions.length > 0);

  return (
    <div className="flex flex-col gap-6">
      <PhaseTrack current={selected} size="lg" progress={false} onSelect={setSelected} />
      <motion.div
        key={phase.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-line bg-panel grid gap-6 rounded-2xl border p-6 md:grid-cols-[1fr_1fr]"
      >
        <div>
          <p className="text-faint text-sm">{phase.question}</p>
          <h2 className="text-ink mt-1 text-2xl font-semibold">{phase.label}</h2>
          <p className="text-muted mt-3 text-lg/relaxed">{phase.plain}</p>
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-faint text-sm">Who does the work</p>
          <ul className="flex flex-col gap-2">
            {workers.map((worker) => (
              <li key={worker.meta.name} className="flex items-baseline gap-3">
                <span className={cn("w-36 shrink-0 font-mono text-sm", worker.meta.text)}>
                  {worker.meta.label}
                </span>
                <span className="text-muted font-mono text-xs">{worker.functions.join(" · ")}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  );
}
