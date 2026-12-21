import { useState } from "react";
import { formatTime } from "../../lib/time";
import { useSettings } from "../../store/settings";
import { AverageDialog } from "./AverageDialog";
import { useSessionStats } from "./useSessionStats";

/** Horizontal, card-less summary. Averages open a breakdown of their solves. */
export function StatsStrip() {
  const st = useSessionStats();
  const precision = useSettings((s) => s.precision);
  const [detail, setDetail] = useState<number | null>(null);
  const pbIsLast = st.last != null && st.best != null && st.count > 1 && st.last === st.best && Number.isFinite(st.best);

  const items: { label: string; value: string; n?: number; tone?: string; title?: string }[] = [
    { label: "Last", value: formatTime(st.last, precision) },
    { label: "Best", value: formatTime(st.best, precision), tone: st.best != null && Number.isFinite(st.best) ? "text-success" : undefined },
    { label: "Ao5", value: formatTime(st.ao5, precision, { round: true }), n: 5 },
    { label: "Ao12", value: formatTime(st.ao12, precision, { round: true }), n: 12 },
    { label: "Ao100", value: formatTime(st.ao100, precision, { round: true }), n: 100 },
    { label: "Mean", value: formatTime(st.mean, precision, { round: true }), title: "Mean of all non-DNF solves in this session" },
    { label: "Solves", value: String(st.count) },
  ];

  return (
    <>
      <dl className="grid w-full grid-cols-4 gap-y-4 sm:grid-cols-7">
        {items.map((it) => {
          const clickable = it.n != null && st.count >= it.n;
          const inner = (
            <>
              <dt className="text-[12px] text-fg-2">{it.label}</dt>
              <dd className={`tabular mt-1 text-[15px] font-semibold sm:text-base ${it.tone ?? "text-fg"}`}>
                {it.value}
                {it.label === "Last" && pbIsLast && <span className="ml-1.5 align-middle text-2xs font-medium text-success">PB</span>}
              </dd>
            </>
          );
          return clickable ? (
            <button
              key={it.label}
              type="button"
              onClick={() => setDetail(it.n!)}
              className="flex flex-col items-center rounded-md py-1 transition-colors duration-150 hover:bg-surface"
              title={`Show the solves in this ${it.label}`}
            >
              {inner}
            </button>
          ) : (
            <div key={it.label} className="flex flex-col items-center py-1" title={it.title}>
              {inner}
            </div>
          );
        })}
      </dl>
      <AverageDialog n={detail} onClose={() => setDetail(null)} />
    </>
  );
}
