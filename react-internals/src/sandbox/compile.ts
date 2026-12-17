import { transform } from "sucrase";

export interface CompileResult {
  /** What a bundler emits for JSX with the automatic runtime (ES modules kept). */
  display: string;
  /** Same code with imports turned into `require` calls, ready to evaluate. */
  runnable: string;
  /** Same JSX compiled with the classic runtime: `React.createElement(...)`. */
  classic: string;
}

export type CompileOutcome = { ok: true; result: CompileResult } | { ok: false; error: string };

export function compileJsx(source: string): CompileOutcome {
  try {
    const display = transform(source, {
      transforms: ["jsx"],
      jsxRuntime: "automatic",
      production: true,
    }).code;
    const runnable = transform(source, {
      transforms: ["jsx", "imports"],
      jsxRuntime: "automatic",
      production: true,
    }).code;
    const classic = transform(source, {
      transforms: ["jsx"],
      jsxRuntime: "classic",
      jsxPragma: "React.createElement",
      jsxFragmentPragma: "React.Fragment",
      production: true,
    }).code;

    return {
      ok: true,
      result: { display: splitInjectedImport(display), runnable, classic: classic.trim() },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/** sucrase glues its injected runtime import onto the first line of the code; give it its own. */
function splitInjectedImport(code: string): string {
  return code.trim().replace(/^(import [^;]+ from "react\/jsx-runtime";)\s*/, "$1\n\n");
}
