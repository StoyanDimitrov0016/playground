import { SCENARIOS } from "~/sandbox/scenarios";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

export interface ScenarioPickerProps {
  value: string;
  onChange: (id: string) => void;
}

export function ScenarioPicker({ value, onChange }: ScenarioPickerProps) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        // Radix reports "" when the pressed item is clicked again; keep the current scenario.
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
