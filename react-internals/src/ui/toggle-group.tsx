import { ToggleGroup as RadixToggleGroup } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "./cn";

/** Radix ToggleGroup: a row of pill buttons, one (or several) pressed. */
export const ToggleGroup = RadixToggleGroup.Root;

export interface ToggleGroupItemProps extends ComponentProps<typeof RadixToggleGroup.Item> {}

export function ToggleGroupItem({ className, ...rest }: ToggleGroupItemProps) {
  return (
    <RadixToggleGroup.Item
      className={cn(
        "border-line text-muted hover:border-ink/50 hover:text-ink data-[state=on]:border-ink data-[state=on]:bg-ink data-[state=on]:text-surface rounded-full border px-3 py-1 text-sm transition-colors",
        className,
      )}
      {...rest}
    />
  );
}
