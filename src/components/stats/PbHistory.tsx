import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useChartColors } from "../../hooks/useTheme";
import { pbIndices } from "../../lib/stats";
import { effectiveTime, formatTime } from "../../lib/time";
import type { Solve } from "../../lib/types";
import { ChartEmpty, TooltipBox } from "./ChartTooltip";

export function PbHistory({ solves, precision }: { solves: Solve[]; precision: 2 | 3 }) {
  const c = useChartColors();
  const pbs = useMemo(() => {
    const t = solves.map(effectiveTime);
    return pbIndices(t).map((i, k, arr) => ({
      n: i + 1,
      date: solves[i].createdAt,
      time: t[i],
      gain: k > 0 ? t[arr[k - 1]] - t[i] : null,
    }));
  }, [solves]);
  if (!pbs.length) return <ChartEmpty>No personal bests yet.</ChartEmpty>;
  const recent = [...pbs].reverse().slice(0, 6);
  return (
    <div className="grid gap-6">
      {pbs.length > 1 ? (
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={pbs} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={c.border} strokeDasharray="3 5" />
              <XAxis dataKey="n" type="number" domain={["dataMin", "dataMax"]} hide />
              <YAxis width={48} tick={{ fill: c.muted, fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatTime(v, 2)} domain={["auto", "auto"]} />
              <Tooltip
                isAnimationActive={false}
                cursor={{ stroke: c.border }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload;
                  return <TooltipBox title={`Solve #${p.n} · ${new Date(p.date).toLocaleDateString()}`} rows={[{ label: "PB single", value: formatTime(p.time, precision) }]} />;
                }}
              />
              <Line type="stepAfter" dataKey="time" stroke={c.success} strokeWidth={2} dot={{ r: 3, fill: c.success, stroke: c.bg, strokeWidth: 2 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : null}
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-2xs uppercase tracking-wider text-muted">
            <th className="pb-2 font-medium">Date</th>
            <th className="pb-2 font-medium">Solve</th>
            <th className="pb-2 text-right font-medium">Time</th>
            <th className="pb-2 text-right font-medium">Improvement</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {recent.map((p) => (
            <tr key={p.n} className="border-t border-line">
              <td className="py-2 text-fg-2">{new Date(p.date).toLocaleDateString(undefined, { dateStyle: "medium" })}</td>
              <td className="py-2 text-muted">#{p.n}</td>
              <td className="py-2 text-right font-medium text-fg">{formatTime(p.time, precision)}</td>
              <td className="py-2 text-right text-success">{p.gain != null ? `−${formatTime(p.gain, precision)}` : "First"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
