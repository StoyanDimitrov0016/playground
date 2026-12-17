import { LANE_NAMES, laneName, TotalLanes } from "~/engine";
import { cn } from "~/ui/cn";

const NAMED = new Map(LANE_NAMES.map(([bit, name]) => [bit, name]));

export interface LaneBitsProps {
  lanes: number;
  label: string;
}

/** A 31-bit lane mask, most urgent bit on the left. */
export function LaneBits({ lanes, label }: LaneBitsProps) {
  const bits = Array.from({ length: TotalLanes }, (_, index) => 1 << index);

  return (
    <div className="flex items-center gap-2">
      <span className="text-faint w-20 shrink-0 font-mono text-[11px]">{label}</span>
      <div className="flex gap-px" title={`${laneName(lanes)} (0b${lanes.toString(2)})`}>
        {bits.map((bit) => {
          const on = (lanes & bit) !== 0;
          const named = NAMED.get(bit) ?? null;

          return (
            <span
              key={bit}
              title={named ?? `bit ${Math.log2(bit)}`}
              className={cn(
                "h-3 w-1.5 rounded-[1px]",
                on && "bg-pkg-scheduler",
                !on && named && "bg-line",
                !on && !named && "bg-panel-2",
              )}
            />
          );
        })}
      </div>
      <span
        className={cn(
          "truncate font-mono text-[11px]",
          lanes ? "text-pkg-scheduler" : "text-faint",
        )}
      >
        {laneName(lanes)}
      </span>
    </div>
  );
}
