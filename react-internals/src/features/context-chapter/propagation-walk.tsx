import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";

import { StepCaption, StepCode, StepControls } from "~/features/step-through/step-controls";
import { useTreeWalk } from "~/features/tree-walk/use-tree-walk";
import { cn } from "~/ui/cn";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

import {
  buildPropagationSteps,
  PROPAGATION_ROWS,
  type Outcome,
  type Scenario,
} from "./propagation-steps";

const STEPS: Record<Scenario, ReturnType<typeof buildPropagationSteps>> = {
  changed: buildPropagationSteps("changed"),
  same: buildPropagationSteps("same"),
};

const OUTCOME_LABEL: Record<Outcome, string> = {
  rendered: "called",
  skipped: "skipped",
  searched: "compared",
};

const INTRO = {
  title: "Press Step",
  text: "The app from the top of the chapter. Pick whether the provider's value changes, then follow one render.",
};

/** How a context change finds its readers through a subtree that memo skips. */
export function PropagationWalk() {
  const [scenario, setScenario] = useState<Scenario>("changed");
  const steps = STEPS[scenario];
  const walk = useTreeWalk({ total: steps.length, interval: 1400 });
  const step = steps[walk.cursor] ?? null;

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-xl border p-3">
      <StepControls
        cursor={walk.cursor}
        total={steps.length}
        onPrev={walk.prev}
        onNext={walk.next}
        onReset={walk.reset}
      >
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[scenario]}
          onValueChange={([next]) => {
            if (next === "changed" || next === "same") {
              setScenario(next);
              walk.reset();
            }
          }}
          aria-label="Whether the provider's value changes"
          className="sm:ml-3"
        >
          <ToggleGroupItem value="changed">setTheme(&quot;dark&quot;)</ToggleGroupItem>
          <ToggleGroupItem value="same">same value</ToggleGroupItem>
        </ToggleGroup>
      </StepControls>

      <ol className="border-line bg-surface flex flex-col gap-1 rounded-lg border p-2 font-mono text-xs">
        {PROPAGATION_ROWS.map((row) => {
          const isFocus = step?.focus === row.id;
          const outcome = step?.outcomes[row.id] ?? null;
          const hasLanes = step?.lanes.includes(row.id) ?? row.id === "app";
          const hasChildLanes = step?.childLanes.includes(row.id) ?? false;

          return (
            <li
              key={row.id}
              style={{ marginLeft: `${row.depth * 0.75}rem` }}
              className={cn(
                "flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md px-2 py-1 transition-colors",
                isFocus ? "bg-pkg-reconciler/15 text-ink" : "text-muted-foreground",
              )}
            >
              {isFocus && step?.direction === "up" ? (
                <ArrowUp aria-label="searching up" className="text-pkg-reconciler size-3" />
              ) : null}
              {isFocus && step?.direction === "down" ? (
                <ArrowDown aria-label="searching down" className="text-pkg-reconciler size-3" />
              ) : null}
              <span className={cn(isFocus && "text-ink")}>{row.label}</span>
              {row.note ? <span className="text-faint hidden sm:inline">{row.note}</span> : null}
              <span className="ml-auto flex flex-wrap items-center gap-1">
                {row.reads ? <Badge tone="plain">reads ThemeContext</Badge> : null}
                {hasLanes ? <Badge tone="lane">lanes</Badge> : null}
                {hasChildLanes ? <Badge tone="lane">childLanes</Badge> : null}
                {outcome ? <Badge tone={outcome}>{OUTCOME_LABEL[outcome]}</Badge> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-faint -mt-1 text-xs">
        <span className="text-pkg-scheduler">lanes</span>: the fiber has work of its own.{" "}
        <span className="text-pkg-scheduler">childLanes</span>: something below it has work.
      </p>

      <StepCode code={step?.code ?? null} />
      <StepCaption title={step?.title ?? INTRO.title} text={step?.text ?? INTRO.text} />
    </figure>
  );
}

interface BadgeProps {
  tone: "plain" | "lane" | Outcome;
  children: string;
}

/** A small label on a fiber's row: what it reads, which lane bits are set, what happened. */
function Badge({ tone, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "rounded-sm border px-1.5 py-px text-[11px]",
        tone === "plain" && "border-line text-muted-foreground",
        tone === "lane" && "border-pkg-scheduler/50 text-pkg-scheduler",
        tone === "rendered" && "border-pkg-dom/50 text-pkg-dom",
        tone === "skipped" && "border-line text-faint",
        tone === "searched" && "border-pkg-reconciler/50 text-pkg-reconciler",
      )}
    >
      {children}
    </span>
  );
}
