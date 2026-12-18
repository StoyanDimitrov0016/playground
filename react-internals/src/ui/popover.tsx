import { Popover as RadixPopover } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "./cn";

/** Radix Popover: a panel that points at the thing it describes and scrolls on its own. */
export const Popover = RadixPopover.Root;
export const PopoverAnchor = RadixPopover.Anchor;
export const PopoverClose = RadixPopover.Close;

export interface PopoverContentProps extends ComponentProps<typeof RadixPopover.Content> {}

export function PopoverContent({ className, children, ...rest }: PopoverContentProps) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        sideOffset={10}
        collisionPadding={16}
        className={cn(
          "border-line bg-panel-2 z-50 flex max-h-[min(var(--radix-popover-content-available-height),36rem)] w-104 max-w-(--radix-popover-content-available-width) flex-col overflow-hidden rounded-xl border shadow-2xl outline-none",
          className,
        )}
        {...rest}
      >
        {children}
        <RadixPopover.Arrow className="fill-line" width={14} height={7} />
      </RadixPopover.Content>
    </RadixPopover.Portal>
  );
}
