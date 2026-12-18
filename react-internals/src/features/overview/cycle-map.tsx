import { PACKAGE_ORDER, PACKAGES } from "~/content/packages";
import { PHASES } from "~/content/phases";
import { cn } from "~/ui/cn";

/** Phases as columns, packages as rows: who does what, when. */
export function CycleMap() {
  return (
    <div className="border-line bg-panel overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[1100px] border-collapse text-left">
        <thead>
          <tr>
            <th className="border-line text-faint w-40 border-b p-3 text-[11px] font-normal">
              package ↓ · phase →
            </th>
            {PHASES.map((phase, index) => (
              <th
                key={phase.id}
                id={`phase-${phase.id}`}
                className="border-line scroll-mt-32 border-b border-l p-3 align-top"
              >
                <div className="flex items-baseline gap-1.5">
                  <span className="text-faint font-mono text-[11px]">{index + 1}</span>
                  <span className="text-ink text-sm font-semibold">{phase.label}</span>
                </div>
                <p className="text-muted-foreground mt-0.5 text-xs font-normal">{phase.question}</p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PACKAGE_ORDER.map((pkg) => {
            const meta = PACKAGES[pkg];

            return (
              <tr key={pkg}>
                <th scope="row" className="border-line border-b p-3 align-top font-normal">
                  <div className={cn("font-mono text-xs", meta.text)}>{meta.label}</div>
                  <div className="text-faint text-[11px]">{meta.role}</div>
                </th>
                {PHASES.map((phase) => {
                  const functions = phase.functions.filter((item) => item.pkg === pkg);

                  return (
                    <td key={phase.id} className="border-line border-b border-l p-2 align-top">
                      <ul className="flex flex-col gap-1">
                        {functions.map((item) => (
                          <li
                            key={item.fn}
                            className={cn(
                              "rounded-md border px-2 py-1 font-mono text-[11px] text-ink",
                              meta.border,
                              meta.bg,
                            )}
                          >
                            {item.fn}
                          </li>
                        ))}
                      </ul>
                    </td>
                  );
                })}
              </tr>
            );
          })}
          <tr>
            <th scope="row" className="text-faint p-3 text-[11px] font-normal">
              in one sentence
            </th>
            {PHASES.map((phase) => (
              <td
                key={phase.id}
                className="border-line text-muted-foreground border-l p-3 align-top text-xs"
              >
                {phase.summary.replaceAll("`", "")}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
