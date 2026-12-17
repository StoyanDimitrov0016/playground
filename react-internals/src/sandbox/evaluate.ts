export interface SandboxGlobals {
  log: (...values: unknown[]) => void;
  setTimeout: (callback: () => void, delay?: number) => void;
}

export type ModuleExports = Record<string, unknown>;

export type EvaluateOutcome = { ok: true; exports: ModuleExports } | { ok: false; error: string };

/**
 * Runs compiled CommonJS-style code. `require("react")` and `require("react/jsx-runtime")`
 * resolve to whatever implementation is passed in: the simulated engine or real React.
 */
export function evaluateModule(
  code: string,
  modules: Record<string, unknown>,
  globals: SandboxGlobals,
): EvaluateOutcome {
  const module = { exports: {} as ModuleExports };

  const require = (name: string): unknown => {
    const resolved = modules[name];

    if (!resolved) {
      throw new Error(`The sandbox can only import: ${Object.keys(modules).join(", ")}`);
    }

    return resolved;
  };

  try {
    // oxlint-disable-next-line typescript/no-implied-eval -- evaluating user code is the point
    const run = new Function("require", "module", "exports", "log", "setTimeout", code);

    run(require, module, module.exports, globals.log, globals.setTimeout);

    return { ok: true, exports: module.exports };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export function formatLogValues(values: unknown[]): string {
  return values
    .map((value) => (typeof value === "string" ? value : JSON.stringify(value)))
    .join(" ");
}
