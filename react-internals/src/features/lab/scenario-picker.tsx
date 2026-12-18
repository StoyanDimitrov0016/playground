import { SCENARIOS } from "~/sandbox/scenarios";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

export interface ScenarioPickerProps {
  value: string;
  onChange: (id: string) => void;
}

export function ScenarioPicker({ value, onChange }: ScenarioPickerProps) {
  return (
    <ToggleGroup
      variant="outline"
      size="sm"
      value={[value]}
      onValueChange={([next]) => {
        // Pressing the selected scenario again empties the group; keep the current one.
        if (next) {
          onChange(next);
        }
      }}
      aria-label="Experiments"
      className="flex flex-wrap gap-1.5"
    >
      {SCENARIOS.map((scenario) => (
        <ToggleGroupItem key={scenario.id} value={scenario.id} title={scenario.teaches}>
          {scenario.title}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
