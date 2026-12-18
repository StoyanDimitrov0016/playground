import { SCENARIO_INFO } from "~/sandbox/scenario-info";
import { Skeleton } from "~/ui/skeleton";

/** The lab's placeholder, laid out with the workbench's own classes so nothing jumps on load. */
export function LabPending() {
  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SCENARIO_INFO.map((scenario) => (
            // The real title, invisible, gives each chip the width of the real button.
            <Skeleton
              key={scenario.id}
              className="flex h-7 items-center border border-transparent px-2.5 text-[0.8rem] font-medium text-transparent select-none"
            >
              {scenario.title}
            </Skeleton>
          ))}
        </div>
        <Skeleton className="ml-auto h-6 w-16" />
      </div>

      <Skeleton className="h-19 rounded-xl" />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(20rem,1fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
        <Skeleton className="h-[calc(100dvh-13rem)] min-h-[560px] rounded-xl" />
      </div>

      <Skeleton className="h-[min(28rem,70dvh)] rounded-xl" />
      <output className="sr-only">Loading the lab…</output>
    </div>
  );
}
