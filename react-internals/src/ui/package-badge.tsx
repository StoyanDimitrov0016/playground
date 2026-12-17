import { PACKAGES } from "~/content/packages";
import type { PackageName } from "~/engine";

import { cn } from "./cn";

export interface PackageBadgeProps {
  pkg: PackageName;
  size?: "sm" | "md";
  className?: string;
}

export function PackageBadge({ pkg, size = "sm", className }: PackageBadgeProps) {
  const meta = PACKAGES[pkg];

  return (
    <span
      title={meta.role}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-mono",
        meta.border,
        meta.bg,
        meta.text,
        size === "sm" ? "px-2 py-px text-[11px]" : "px-2.5 py-0.5 text-xs",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}
