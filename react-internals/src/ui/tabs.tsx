import { Tabs as RadixTabs } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "./cn";

/** Radix Tabs with the app's one look: an underlined row of labels. */
export const Tabs = RadixTabs.Root;

export interface TabsListProps extends ComponentProps<typeof RadixTabs.List> {}

export function TabsList({ className, ...rest }: TabsListProps) {
  return (
    <RadixTabs.List
      className={cn("border-line flex gap-4 border-b px-3 pt-2.5", className)}
      {...rest}
    />
  );
}

export interface TabsTriggerProps extends ComponentProps<typeof RadixTabs.Trigger> {}

export function TabsTrigger({ className, ...rest }: TabsTriggerProps) {
  return (
    <RadixTabs.Trigger
      className={cn(
        "text-faint hover:text-muted data-[state=active]:border-ink data-[state=active]:text-ink -mb-px rounded-t-sm border-b-2 border-transparent px-1 pb-2 text-sm transition-colors",
        className,
      )}
      {...rest}
    />
  );
}

export const TabsContent = RadixTabs.Content;
