import { useState } from "react";

import { cn } from "~/ui/cn";

import { CATALOG_FIBERS, type CatalogFiber, type CatalogFiberId } from "./catalog-fibers";
import { CatalogFiberView } from "./catalog-fiber-view";

/**
 * One app, every fiber it produces. Pick a fiber on the left to read its fields on the right;
 * pointer fields are links, so you can walk the tree the way React does.
 */
export function FiberCatalog() {
  const [selectedId, setSelectedId] = useState<CatalogFiberId>("counter");
  const selected = CATALOG_FIBERS.find((item) => item.id === selectedId) ?? CATALOG_FIBERS[0];

  // Every fiber is rendered, stacked in one grid cell, and only the selected one is visible.
  // The figure then takes the size of the largest fiber, so it never jumps while you click around,
  // and it needs no fixed width or height.
  return (
    <figure className="border-line bg-panel mx-auto grid w-fit max-w-full overflow-hidden rounded-xl border lg:grid-cols-[auto_minmax(0,auto)]">
      <p className="text-faint border-line flex items-center border-b px-4 py-2.5 font-mono text-xs lg:col-start-1 lg:row-start-1 lg:border-r">
        The fiber tree
      </p>
      <ol
        aria-label="Fibers"
        className="border-line flex flex-col border-b p-2 lg:col-start-1 lg:row-start-2 lg:border-r lg:border-b-0"
      >
        {CATALOG_FIBERS.map((item) => (
          <li key={item.id}>
            <TreeButton
              fiber={item}
              selected={item.id === selected?.id}
              onSelect={() => setSelectedId(item.id)}
            />
          </li>
        ))}
      </ol>
      <div className="border-line grid border-b px-4 py-2.5 font-mono lg:col-start-2 lg:row-start-1">
        {CATALOG_FIBERS.map((item) => (
          <p
            key={item.id}
            aria-hidden={item.id !== selected?.id}
            className={cn(
              "col-start-1 row-start-1 flex items-baseline gap-2 self-center",
              item.id !== selected?.id && "invisible",
            )}
          >
            <span className="text-ink text-sm">{item.label}</span>
            <span className="text-faint text-xs">{item.tagName}</span>
          </p>
        ))}
      </div>
      <div className="grid min-w-0 lg:col-start-2 lg:row-start-2">
        {CATALOG_FIBERS.map((item) => (
          <CatalogFiberView
            key={item.id}
            fiber={item}
            visible={item.id === selected?.id}
            onSelect={setSelectedId}
          />
        ))}
      </div>
    </figure>
  );
}

interface TreeButtonProps {
  fiber: CatalogFiber;
  selected: boolean;
  onSelect: () => void;
}

function TreeButton({ fiber, selected, onSelect }: TreeButtonProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{ paddingLeft: `${0.5 + fiber.depth * 0.9}rem` }}
      className={cn(
        "block w-full truncate rounded-md py-1 pr-2 text-left font-mono text-xs transition-colors",
        selected ? "bg-panel-2 text-ink" : "text-muted-foreground hover:text-ink",
      )}
    >
      {fiber.label}
    </button>
  );
}
