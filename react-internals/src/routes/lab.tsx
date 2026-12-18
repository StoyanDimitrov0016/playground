import { createFileRoute } from "@tanstack/react-router";

import { LabWorkbench } from "~/features/lab/lab-workbench";
import { LabPending } from "~/features/lab/lab-pending";
import { DEFAULT_SCENARIO_ID } from "~/sandbox/scenario-info";
import { findScenario } from "~/sandbox/scenarios";

interface LabSearch {
  scenario: string;
}

export const Route = createFileRoute("/lab")({
  validateSearch: (search: Record<string, unknown>): LabSearch => ({
    scenario: typeof search.scenario === "string" ? search.scenario : DEFAULT_SCENARIO_ID,
  }),
  ssr: false,
  pendingComponent: LabPending,
  component: LabRoute,
});

function LabRoute() {
  const { scenario } = Route.useSearch();
  const navigate = Route.useNavigate();
  const current = findScenario(scenario);

  return (
    <LabWorkbench
      key={current.id}
      scenario={current}
      onScenarioChange={(id) => {
        void navigate({ search: { scenario: id } });
      }}
    />
  );
}
