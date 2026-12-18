import { createFileRoute } from "@tanstack/react-router";

import { LabWorkbench } from "~/features/lab/lab-workbench";
import { LabPending } from "~/features/shell/route-states";
import { DEFAULT_SCENARIO_ID, findScenario } from "~/sandbox/scenarios";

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
