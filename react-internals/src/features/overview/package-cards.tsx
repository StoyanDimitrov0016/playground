import { PACKAGE_ORDER, PACKAGES } from "~/content/packages";
import { cn } from "~/ui/cn";
import { Markdown } from "~/ui/markdown";

export function PackageCards() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {PACKAGE_ORDER.map((pkg) => {
        const meta = PACKAGES[pkg];

        return (
          <li key={pkg} className={cn("rounded-xl border bg-panel p-4", meta.border)}>
            <div className={cn("font-mono text-sm", meta.text)}>{meta.label}</div>
            <div className="text-faint text-xs">{meta.role}</div>
            <Markdown source={meta.summary} className="mt-2 text-xs" />
          </li>
        );
      })}
    </ul>
  );
}
