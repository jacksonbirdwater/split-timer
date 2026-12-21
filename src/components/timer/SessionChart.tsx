import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { useChartColors } from "../../hooks/useTheme";
import { effectiveTime, formatTime } from "../../lib/time";
import { useData } from "../../store/data";
import { useSettings } from "../../store/settings";

const N = 50;

export function SessionChart() {
  const solves = useData((s) => s.solves);
  const precision = useSettings((s) => s.precision);
  const c = useChartColors();
  const data = useMemo(() => {
    const offset = Math.max(0, solves.length - N);
    return solves.slice(-N).map((s, i) => {
      const t = effectiveTime(s);
      return { n: offset + i + 1, t: Number.isFinite(t) ? t : null };
    });
  }, [solves]);
  const finite = data.filter((d) => d.t != null).length;

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[13px] font-medium text-fg">Session performance</h3>
        <span className="text-[12px] text-muted">{data.length ? `Last ${data.length} solve${data.length === 1 ? "" : "s"}` : ""}</span>
      </div>
      <div className="relative mt-3 min-h-0 flex-1">
        {finite < 2 ? (
          <div className="grid h-full place-items-center rounded-md border border-dashed border-line text-[12px] text-muted">
            Your times will chart here after a couple of solves.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
              <CartesianGrid vertical={false} stroke={c.border} strokeDasharray="4 6" />
              <YAxis hide domain={["dataMin - 500", "dataMax + 500"]} />
              <Tooltip
                cursor={{ stroke: c.border }}
                isAnimationActive={false}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-md border border-line bg-elevated px-2.5 py-1.5 text-[12px] shadow-lg">
                      <span className="text-muted">#{payload[0].payload.n}</span>{" "}
                      <span className="tabular font-medium text-fg">{formatTime(payload[0].value as number, precision)}</span>
                    </div>
                  ) : null
                }
              />
              <Line
                type="linear"
                dataKey="t"
                stroke={c.accent}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: c.accent, stroke: c.bg, strokeWidth: 2 }}
                isAnimationActive={false}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
