import { createFileRoute, Link } from "@tanstack/react-router";

import { ChapterCards } from "~/features/overview/chapter-cards";
import { CycleMap } from "~/features/overview/cycle-map";
import { PackageCards } from "~/features/overview/package-cards";
import { PhaseExplorer } from "~/features/overview/phase-explorer";

export const Route = createFileRoute("/")({
  component: OverviewPage,
});

function OverviewPage() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-14">
      <section className="flex flex-col gap-10">
        <div className="max-w-2xl">
          <h1 className="text-ink text-4xl font-semibold tracking-tight">
            What happens after <code className="text-pkg-react">setState</code>?
          </h1>
          <p className="text-muted mt-3 text-lg">
            Every update walks the same six steps. Click one.
          </p>
        </div>
        <PhaseExplorer />
        <div>
          <Link
            to="/lab"
            search={{ scenario: "batching" }}
            className="bg-ink text-surface inline-flex rounded-lg px-4 py-2 font-medium hover:bg-white"
          >
            Watch it happen, step by step →
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-ink text-lg font-semibold">Or go one idea at a time</h2>
        <ChapterCards />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-ink text-lg font-semibold">The whole map</h2>
          <p className="text-muted mt-1">
            For reference: every function from the lab, by phase and by package.
          </p>
        </div>
        <CycleMap />
        <PackageCards />
      </section>
    </main>
  );
}
