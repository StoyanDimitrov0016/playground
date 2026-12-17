import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "./cn";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "solid" | "ghost";
  active?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "ghost",
  active = false,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        variant === "solid"
          ? "bg-ink text-surface hover:bg-white"
          : "text-muted hover:bg-panel-2 hover:text-ink",
        active && "bg-panel-2 text-ink",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
