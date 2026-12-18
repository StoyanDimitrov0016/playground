import { RotateCcw } from "lucide-react";

import { Button } from "./button";

export interface ResetButtonProps {
  onClick: () => void;
  disabled?: boolean;
  className?: string | null;
}

/** The Reset button every interactive widget uses: puts the widget back as it first appeared. */
export function ResetButton({ onClick, disabled = false, className = null }: ResetButtonProps) {
  return (
    <Button
      size="xs"
      variant="ghost"
      onClick={onClick}
      disabled={disabled}
      className={className ?? ""}
    >
      <RotateCcw className="size-3" /> Reset
    </Button>
  );
}
