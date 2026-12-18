import type { ReactNode } from "react";

export interface InspectorSectionProps {
  title: string;
  field?: string;
  children: ReactNode;
}

export function InspectorSection({ title, field, children }: InspectorSectionProps) {
  return (
    <section className="border-line flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <header className="flex items-baseline gap-2">
        <h3 className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
          {title}
        </h3>
        {field ? <code className="text-faint font-mono text-[11px]">{field}</code> : null}
      </header>
      {children}
    </section>
  );
}
