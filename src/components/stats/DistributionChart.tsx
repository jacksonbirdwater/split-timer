import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useChartColors } from "../../hooks/useTheme";
import { histogram } from "../../lib/stats";
import { formatTime } from "../../lib/time";
import { ChartEmpty, TooltipBox } from "./ChartTooltip";

export function DistributionChart({ times }: { times: number[] }) {
  const c = useChartColors();
  const bins = useMemo(() => histogram(times), [times]);
  if (bins.length < 2) return <ChartEmpty>Not enough solves to show a distribution.</ChartEmpty>;
  const width = bins[0].end - bins[0].start;
  // Whole-second bins read as "12", finer bins as "12.5" / "12.25".
  const fmt = (ms: number) => (width % 1000 === 0 ? formatTime(ms, 2).replace(/\.00$/, "") : formatTime(ms, 2).replace(/0$/, ""));
  const data = bins.map((b, i) => ({
    label: i === bins.length - 1 ? `${fmt(b.start)}+` : fmt(b.start),
    range: `${i === 0 ? "≤ " : ""}${fmt(b.start)} – ${fmt(b.end)}${i === bins.length - 1 ? "+" : ""}`,
    count: b.count,
  }));
  return (
    <div className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke={c.border} strokeDasharray="3 5" />
          <XAxis dataKey="label" tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.border }} interval="preserveStartEnd" />
          <YAxis width={32} tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: c.elevated }}
            content={({ active, payload }) =>
              active && payload?.length ? <TooltipBox title={payload[0].payload.range} rows={[{ label: "Solves", value: String(payload[0].payload.count) }]} /> : null
            }
          />
          <Bar dataKey="count" fill={c.accent} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
