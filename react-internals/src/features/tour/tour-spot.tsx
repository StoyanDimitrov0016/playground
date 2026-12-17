import { X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "~/ui/button";
import { cn } from "~/ui/cn";
import { Popover, PopoverAnchor, PopoverClose, PopoverContent } from "~/ui/popover";

import type { Tour } from "./use-tour";

export interface TourSpotProps<Id extends string> {
  id: Id;
  tour: Tour<Id>;
  /** Which side of the area the tip appears on. */
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
  children: ReactNode;
}

/** Wraps one area of the page. When the tour reaches it, it lights up and a tip points at it. */
export function TourSpot<Id extends string>({
  id,
  tour,
  side = "bottom",
  className,
  children,
}: TourSpotProps<Id>) {
  const stop = tour.active?.id === id ? tour.active : null;

  return (
    <Popover
      open={!!stop}
      onOpenChange={(open) => {
        if (!open) {
          tour.close();
        }
      }}
    >
      <PopoverAnchor asChild>
        <div
          className={cn(
            "rounded-xl transition-shadow",
            stop && "ring-pkg-react ring-offset-surface ring-2 ring-offset-4",
            className,
          )}
        >
          {children}
        </div>
      </PopoverAnchor>
      {stop ? (
        <PopoverContent
          side={side}
          align="start"
          className="border-pkg-react/60 w-80 p-4"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <div className="flex items-start gap-2">
            <h3 className="text-ink flex-1 font-semibold">{stop.title}</h3>
            <PopoverClose aria-label="Close the tour" className="text-faint hover:text-ink">
              <X className="size-4" />
            </PopoverClose>
          </div>
          <p className="text-muted mt-1.5 text-sm">{stop.body}</p>
          <div className="mt-3 flex items-center">
            <span className="text-faint text-xs">
              {tour.index + 1} of {tour.total}
            </span>
            <Button variant="solid" className="ml-auto" onClick={tour.next}>
              {tour.index + 1 === tour.total ? "Got it" : "Next tip"}
            </Button>
          </div>
        </PopoverContent>
      ) : null}
    </Popover>
  );
}
