import { Switch as RadixSwitch } from "radix-ui";
import { useId, type ReactNode } from "react";

import { cn } from "./cn";

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}

/** Radix Switch with its label. */
export function Switch({ checked, onCheckedChange, children, className }: SwitchProps) {
  const id = useId();

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <RadixSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="border-line bg-panel-2 data-[state=checked]:bg-pkg-react relative h-5 w-9 shrink-0 rounded-full border transition-colors"
      >
        <RadixSwitch.Thumb className="bg-ink block size-3.5 translate-x-0.5 rounded-full transition-transform data-[state=checked]:translate-x-4" />
      </RadixSwitch.Root>
      <label htmlFor={id} className="text-muted text-sm">
        {children}
      </label>
    </div>
  );
}
