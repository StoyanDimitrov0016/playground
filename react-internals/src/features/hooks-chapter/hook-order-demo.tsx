import { useId, useState } from "react";

import { CodeBlock } from "~/ui/code-block";
import { cn } from "~/ui/cn";
import { Switch } from "~/ui/switch";

import { alignHooks, hookCallsFor, MAX_HOOK_CALLS, type HookRow } from "./hook-order";

const SAMPLE_CODE = `function Profile({ showNickname }) {
  const [name, setName] = useState("Ada");
  if (showNickname) {
    const [nickname, setNickname] = useState("ace"); // ← conditional
  }
  const [age, setAge] = useState(36);
  useEffect(() => save(name, age), [name, age]);
  // …
}`;

// Short enough to stay on one line, so the table never changes height.
const STATUS_TEXT: Record<HookRow["status"], string> = {
  match: "its own value ✓",
  mismatch: "another hook's value ✗",
  extra: "nothing to read ✗",
  missing: "left unused ✗",
};

export function HookOrderDemo() {
  const [firstOn, setFirstOn] = useState(false);
  const [secondOn, setSecondOn] = useState(true);
  const firstId = useId();
  const secondId = useId();
  const rows = alignHooks(hookCallsFor(firstOn), hookCallsFor(secondOn));
  const padding = Array.from({ length: MAX_HOOK_CALLS - rows.length }, (_, index) => index);
  const broken = rows.some((row) => row.status !== "match");

  return (
    <figure className="border-line bg-panel flex flex-col gap-4 rounded-xl border p-4">
      <CodeBlock code={SAMPLE_CODE} />
      <div className="flex flex-wrap gap-6">
        <label htmlFor={firstId} className="text-muted-foreground flex items-center gap-2 text-sm">
          <Switch id={firstId} checked={firstOn} onCheckedChange={setFirstOn} />
          render 1: showNickname = {String(firstOn)}
        </label>
        <label htmlFor={secondId} className="text-muted-foreground flex items-center gap-2 text-sm">
          <Switch id={secondId} checked={secondOn} onCheckedChange={setSecondOn} />
          render 2: showNickname = {String(secondOn)}
        </label>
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
                className={cn(
                  "py-1.5 whitespace-nowrap",
                  row.status === "match" ? "text-pkg-dom" : "text-red-300",
                )}
              >
                {STATUS_TEXT[row.status]}
              </td>
            </tr>
          ))}
          {padding.map((index) => (
            <tr key={`padding-${index}`} aria-hidden className="border-line border-t">
              <td className="py-1.5" colSpan={4}>
                &nbsp;
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-muted-foreground min-h-10 text-sm">
        {broken
          ? "The renders disagree on positions. React only has positions, so values get crossed or the list runs out."
          : "Same calls in the same order: every hook finds its own object."}
      </figcaption>
    </figure>
  );
}
