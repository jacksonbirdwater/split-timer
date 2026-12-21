import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useChartColors } from "../../hooks/useTheme";
import { formatDuration } from "../../lib/time";
import type { Solve } from "../../lib/types";
import { TooltipBox } from "./ChartTooltip";

const DAY = 86400000;
const WEEKS = 26;
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Daily heatmap for the last 26 weeks plus solves per week. Sequential single-hue scale. */
export function Activity({ solves }: { solves: Solve[] }) {
  const c = useChartColors();
  const [hover, setHover] = useState<{ date: Date; count: number } | null>(null);

  const { days, max, weeks } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of solves) {
      const k = dayKey(new Date(s.createdAt));
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const today = startOfDay(Date.now());
    // Grid starts on the Monday WEEKS-1 weeks ago.
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
    const days: { date: Date; count: number; future: boolean }[] = [];
    for (let i = 0; i < WEEKS * 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push({ date: d, count: counts.get(dayKey(d)) ?? 0, future: d > today });
    }
    const weeks = Array.from({ length: 12 }, (_, w) => {
      const from = new Date(today.getTime() - ((today.getDay() + 6) % 7) * DAY - (11 - w) * 7 * DAY);
      const to = from.getTime() + 7 * DAY;
      const inWeek = solves.filter((s) => s.createdAt >= from.getTime() && s.createdAt < to);
      return {
        label: from.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        solves: inWeek.length,
        time: inWeek.reduce((a, s) => a + s.time, 0),
      };
    });
    return { days, max: Math.max(1, ...days.map((d) => d.count)), weeks };
  }, [solves]);

  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  const opacity = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="grid gap-8 lg:grid-cols-[auto_1fr]">
      <div>
        <div className="mb-3 h-5 text-[12px] text-fg-2" aria-live="polite">
          {hover
            ? `${hover.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${hover.count} solve${hover.count === 1 ? "" : "s"}`
            : "Daily solves, last 26 weeks"}
        </div>
        <div className="overflow-x-auto pb-1">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" onMouseLeave={() => setHover(null)} role="img" aria-label="Daily activity heatmap">
            {days.map((d) => (
              <div
                key={d.date.getTime()}
                onMouseEnter={() => !d.future && setHover(d)}
                className={`size-3 rounded-[3px] ${d.future ? "opacity-0" : ""}`}
                style={{
                  background: d.count ? c.accent : c.elevated,
                  opacity: d.future ? 0 : d.count ? opacity[level(d.count)] : 1,
                  outline: hover?.date.getTime() === d.date.getTime() ? `1px solid ${c.text2}` : undefined,
                }}
              />
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-2xs text-muted">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="size-2.5 rounded-[2px]" style={{ background: l ? c.accent : c.elevated, opacity: l ? opacity[l] : 1 }} />
          ))}
          More
        </div>
      </div>
      <div className="min-w-0">
        <div className="mb-3 h-5 text-[12px] text-fg-2">Solves per week</div>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeks} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
              <CartesianGrid vertical={false} stroke={c.border} strokeDasharray="3 5" />
              <XAxis dataKey="label" tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.border }} interval="preserveStartEnd" />
              <YAxis width={32} tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                isAnimationActive={false}
                cursor={{ fill: c.elevated }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipBox
                      title={`Week of ${payload[0].payload.label}`}
                      rows={[
                        { label: "Solves", value: String(payload[0].payload.solves) },
                        { label: "Solving time", value: formatDuration(payload[0].payload.time) },
                      ]}
                    />
                  ) : null
                }
              />
              <Bar dataKey="solves" fill={c.accent} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
