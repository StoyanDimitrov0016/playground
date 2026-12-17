import type { FiberSnapshot } from "~/engine";

export interface FiberLinkProps {
  fiber: FiberSnapshot | null;
  onSelect: (id: number) => void;
}

export function FiberLink({ fiber, onSelect }: FiberLinkProps) {
  if (!fiber) {
    return <span className="text-faint font-mono text-[11px]">null</span>;
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(fiber.id)}
      className="bg-panel-2 text-ink hover:bg-line rounded-sm px-1.5 py-px font-mono text-[11px]"
    >
      {fiber.name} #{fiber.id}
    </button>
  );
}
