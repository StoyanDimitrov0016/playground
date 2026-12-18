export interface HookCall {
  kind: "useState" | "useEffect" | "useRef" | "useMemo";
  label: string;
}

export interface HookRow {
  index: number;
  previous: HookCall | null;
  next: HookCall | null;
  status: "match" | "mismatch" | "extra" | "missing";
}

/** The hooks the sample form calls, depending on whether it shows a nickname field. */
export function hookCallsFor(conditionOn: boolean): HookCall[] {
  const calls: HookCall[] = [{ kind: "useState", label: "name" }];

  if (conditionOn) {
    calls.push({ kind: "useState", label: "nickname" });
  }

  calls.push({ kind: "useState", label: "age" }, { kind: "useEffect", label: "save" });

  return calls;
}

/** The most hooks the sample can call: rows are always drawn for this many, so nothing jumps. */
export const MAX_HOOK_CALLS = 4;

/** Lines up two renders by POSITION, exactly like updateWorkInProgressHook does. */
export function alignHooks(previous: HookCall[], next: HookCall[]): HookRow[] {
  const rows: HookRow[] = [];
  const length = Math.max(previous.length, next.length);

  for (let index = 0; index < length; index += 1) {
    const before = previous[index] ?? null;
    const after = next[index] ?? null;

    let status: HookRow["status"] = "match";

    if (!before) {
      status = "extra";
    } else if (!after) {
      status = "missing";
    } else if (before.kind !== after.kind || before.label !== after.label) {
      status = "mismatch";
    }

    rows.push({ index, previous: before, next: after, status });
  }

  return rows;
}
