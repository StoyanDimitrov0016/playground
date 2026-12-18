import { PACKAGES } from "~/content/packages";
import type { PackageName, TaskSnapshot } from "~/engine";
import { cn } from "~/ui/cn";

export interface QueueRowProps {
  label: string;
  pkg: PackageName;
  items: TaskSnapshot[];
}

export function QueueRow({ label, pkg, items }: QueueRowProps) {
  const meta = PACKAGES[pkg];

  return (
    // A row of its parent's two-column grid, so every label column fits the longest label.
    <div className="col-span-2 grid grid-cols-subgrid items-start">
      <span className="text-faint pt-0.5 font-mono text-[11px]">{label}</span>
      <ul className="flex min-w-0 flex-wrap gap-1">
        {items.length === 0 ? <li className="text-faint font-mono text-[11px]">empty</li> : null}
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "truncate rounded-sm border px-1.5 py-px font-mono text-[11px]",
              meta.border,
              meta.text,
            )}
          >
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
