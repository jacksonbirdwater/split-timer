import type { ReactNode } from "react";

export function TooltipBox({ title, rows }: { title: ReactNode; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="min-w-36 rounded-md border border-line bg-elevated px-3 py-2 text-[12px] shadow-lg shadow-black/30">
      <div className="mb-1 text-muted">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 leading-5">
          <span className="flex items-center gap-1.5 text-fg-2">
            {r.color && <span className="inline-block h-0.5 w-3 rounded-full" style={{ background: r.color }} />}
            {r.label}
          </span>
          <span className="tabular font-medium text-fg">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export function Section({ title, description, children, right }: { title: string; description?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-fg">{title}</h2>
          {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function ChartEmpty({ children }: { children: ReactNode }) {
  return <div className="grid h-full min-h-40 place-items-center rounded-md border border-dashed border-line px-6 text-center text-[13px] text-muted">{children}</div>;
}
