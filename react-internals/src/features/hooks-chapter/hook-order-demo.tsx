import { useState } from "react";

import { CodeBlock } from "~/ui/code-block";
import { cn } from "~/ui/cn";
import { Switch } from "~/ui/switch";

import { alignHooks, hookCallsFor, type HookRow } from "./hook-order";

const SAMPLE_CODE = `const [count] = useState(0);
if (condition) {
  const [extra] = useState("!");   // ← conditional hook
}
useEffect(syncTitle, [count]);
const input = useRef(null);`;

const STATUS_TEXT: Record<HookRow["status"], string> = {
  match: "same slot, same hook ✓",
  mismatch: "reads another hook's state ✗",
  extra: "no node in the current list → “Rendered more hooks” ✗",
  missing: "node left unused → “Rendered fewer hooks” ✗",
};

export function HookOrderDemo() {
  const [firstOn, setFirstOn] = useState(false);
  const [secondOn, setSecondOn] = useState(true);
  const rows = alignHooks(hookCallsFor(firstOn), hookCallsFor(secondOn));
  const broken = rows.some((row) => row.status !== "match");

  return (
    <figure className="border-line bg-panel flex flex-col gap-4 rounded-xl border p-4">
      <CodeBlock code={SAMPLE_CODE} />
      <div className="flex flex-wrap gap-6">
        <Switch checked={firstOn} onCheckedChange={setFirstOn}>
          render 1: condition is {String(firstOn)}
        </Switch>
        <Switch checked={secondOn} onCheckedChange={setSecondOn}>
          render 2: condition is {String(secondOn)}
        </Switch>
      </div>
      <table className="w-full text-left font-mono text-[12px]">
        <thead className="text-faint">
          <tr>
            <th className="py-1 font-normal">slot</th>
            <th className="py-1 font-normal">current list (render 1)</th>
            <th className="py-1 font-normal">this call (render 2)</th>
            <th className="py-1 font-normal">result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.index} className="border-line border-t">
              <td className="text-faint py-1.5">#{row.index}</td>
              <td className="text-ink py-1.5">
                {row.previous ? `${row.previous.kind} (${row.previous.label})` : "—"}
              </td>
              <td className="text-ink py-1.5">
                {row.next ? `${row.next.kind} (${row.next.label})` : "—"}
              </td>
              <td
                className={cn("py-1.5", row.status === "match" ? "text-pkg-dom" : "text-red-300")}
              >
                {STATUS_TEXT[row.status]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-muted text-sm">
        {broken
          ? "The two renders disagree on positions. React only has positions, so state gets crossed or the list runs out."
          : "Same calls in the same order: every hook finds its own node."}
      </figcaption>
    </figure>
  );
}
