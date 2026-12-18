import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown } from "lucide-react";

import { CycleMap } from "~/features/overview/cycle-map";
import { PackageCards } from "~/features/overview/package-cards";
import { PhaseExplorer } from "~/features/overview/phase-explorer";
import { ArticleColumn, ArticlePage } from "~/ui/article";
import { buttonVariants } from "~/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "~/ui/collapsible";

export const Route = createFileRoute("/")({
  component: OverviewPage,
});

function OverviewPage() {
  return (
    <ArticlePage className="gap-12 py-14">
      <ArticleColumn>
        <p className="text-faint font-mono text-xs">Inside React 19</p>
        <h1 className="text-ink mt-2 text-4xl font-semibold tracking-tight">
          What happens after <code className="text-pkg-react">setState</code>?
        </h1>
        <p className="text-muted-foreground mt-3 text-lg/relaxed">
          A visual guide to how React works inside: how JSX becomes fibers, how React walks them,
          and where your state lives between renders.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/philosophy" className={buttonVariants()}>
            Start reading <ArrowRight />
          </Link>
          <Link
            to="/lab"
            search={{ scenario: "batching" }}
            className={buttonVariants({ variant: "outline" })}
          >
            Step through a render
          </Link>
        </div>
      </ArticleColumn>

      <section className="flex flex-col gap-4">
        <ArticleColumn>
          <h2 className="text-ink text-xl font-semibold">Every update takes the same six steps</h2>
          <p className="text-muted-foreground mt-1">
            Click one to see what happens and who does it.
          </p>
        </ArticleColumn>
        <PhaseExplorer />
      </section>

      <Collapsible className="flex flex-col gap-4">
        <ArticleColumn>
          <CollapsibleTrigger className="group text-muted-foreground hover:text-ink flex items-center gap-2 text-sm">
            <ChevronDown className="size-4 transition-transform group-data-panel-open:rotate-180" />
            Reference: every function, by phase and by package
          </CollapsibleTrigger>
        </ArticleColumn>
        <CollapsibleContent className="flex flex-col gap-4">
          <CycleMap />
          <PackageCards />
        </CollapsibleContent>
      </Collapsible>
    </ArticlePage>
  );
}
