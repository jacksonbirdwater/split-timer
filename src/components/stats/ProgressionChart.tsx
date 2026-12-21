import { useMemo, useState } from "react";
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { useChartColors } from "../../hooks/useTheme";
import { rollingAverage } from "../../lib/stats";
import { effectiveTime, formatTime } from "../../lib/time";
import type { Solve } from "../../lib/types";
import { ChartEmpty, TooltipBox } from "./ChartTooltip";

const MAX_POINTS = 1500;
const fin = (v: number | null) => (v != null && Number.isFinite(v) ? v : null);

export function ProgressionChart({ solves, precision }: { solves: Solve[]; precision: 2 | 3 }) {
  const c = useChartColors();
  const [show, setShow] = useState({ single: true, ao5: true, ao12: true, ao100: true });
  const series = [
    { key: "single", label: "Single", color: c.muted },
    { key: "ao5", label: "Ao5", color: c.series[0] },
    { key: "ao12", label: "Ao12", color: c.series[1] },
    { key: "ao100", label: "Ao100", color: c.series[2] },
  ] as const;

  const data = useMemo(() => {
    const t = solves.map(effectiveTime);
    const a5 = rollingAverage(t, 5);
    const a12 = rollingAverage(t, 12);
    const a100 = rollingAverage(t, 100);
    const step = Math.max(1, Math.ceil(t.length / MAX_POINTS));
    const out = [];
    for (let i = 0; i < t.length; i += step) {
      out.push({ n: i + 1, date: solves[i].createdAt, single: fin(t[i]), ao5: fin(a5[i]), ao12: fin(a12[i]), ao100: fin(a100[i]) });
    }
    // Y range from the 1st–98th percentile of singles so rare outliers don't flatten the chart.
    const ok = t.filter(Number.isFinite).sort((a, b) => a - b);
    const q = (x: number) => ok[Math.min(ok.length - 1, Math.max(0, Math.floor(x * (ok.length - 1))))] ?? 0;
    const lo = Math.max(0, Math.floor((q(0.01) * 0.95) / 1000) * 1000);
    const hi = Math.ceil((q(0.98) * 1.05) / 1000) * 1000;
    return { rows: out, sampled: step > 1, domain: [lo, Math.max(hi, lo + 1000)] as [number, number] };
  }, [solves]);

  if (solves.length < 2) return <ChartEmpty>Record a few solves to see your progression.</ChartEmpty>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1" role="group" aria-label="Series">
        {series.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={show[s.key]}
            onClick={() => setShow({ ...show, [s.key]: !show[s.key] })}
            className={`inline-flex h-7 items-center gap-2 rounded-md px-2.5 text-[12px] font-medium transition-colors duration-150 hover:bg-elevated ${show[s.key] ? "text-fg" : "text-muted line-through decoration-muted/60"}`}
          >
            <span className="inline-block h-0.5 w-3.5 rounded-full" style={{ background: s.color, opacity: show[s.key] ? 1 : 0.35 }} />
            {s.label}
          </button>
        ))}
        {data.sampled && <span className="ml-2 text-[12px] text-muted">Showing every {Math.ceil(solves.length / MAX_POINTS)}th solve</span>}
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data.rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={c.border} strokeDasharray="3 5" />
            <XAxis dataKey="n" type="number" domain={["dataMin", "dataMax"]} tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.border }} allowDecimals={false} />
            <YAxis width={56} tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatTime(v, 2).replace(/\.\d+$/, "")} domain={data.domain} allowDataOverflow />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: c.border }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload;
                return (
                  <TooltipBox
                    title={`#${p.n} · ${new Date(p.date).toLocaleDateString()}`}
                    rows={series.filter((s) => show[s.key] && p[s.key] != null).map((s) => ({ label: s.label, value: formatTime(p[s.key], precision, { round: s.key !== "single" }), color: s.color }))}
                  />
                );
              }}
            />
            {show.single && <Scatter dataKey="single" fill={c.muted} shape={(p: any) => <circle cx={p.cx} cy={p.cy} r={2} fill={c.muted} fillOpacity={0.55} />} isAnimationActive={false} />}
            {series.slice(1).map((s) =>
              show[s.key] ? <Line key={s.key} dataKey={s.key} stroke={s.color} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} activeDot={{ r: 4, stroke: c.bg, strokeWidth: 2 }} /> : null,
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

