import { useMemo, useState } from "react";
import { Activity } from "../components/stats/Activity";
import { Section } from "../components/stats/ChartTooltip";
import { DistributionChart } from "../components/stats/DistributionChart";
import { PbHistory } from "../components/stats/PbHistory";
import { ProgressionChart } from "../components/stats/ProgressionChart";
import { Button } from "../components/ui/Button";
import { Segmented } from "../components/ui/Controls";
import { Menu } from "../components/ui/Menu";
import { useAllData } from "../hooks/useAllData";
import { navigate } from "../hooks/useRoute";
import { PUZZLES, puzzleName, type PuzzleId } from "../lib/puzzles";
import { relativeTime, summarize, type Summary } from "../lib/summary";
import { effectiveTime, formatDuration, formatTime } from "../lib/time";
import { useCurrentSession } from "../store/data";
import { useSettings } from "../store/settings";
import type { Solve } from "../lib/types";

type Range = "7" | "30" | "90" | "365" | "all";
const RANGES: { value: Range; label: string }[] = [
  { value: "7", label: "7D" },
  { value: "30", label: "30D" },
  { value: "90", label: "90D" },
  { value: "365", label: "1Y" },
  { value: "all", label: "All" },
];

export default function StatsPage() {
  const { loaded, sessions, solves } = useAllData();
  const current = useCurrentSession();
  const precision = useSettings((s) => s.precision);
  const [puzzle, setPuzzle] = useState<PuzzleId>(current?.puzzle ?? "333");
  const [sessionId, setSessionId] = useState<string>("all");
  const [range, setRange] = useState<Range>("all");

  const puzzleSessions = sessions.filter((s) => s.puzzle === puzzle);
  const validSession = sessionId === "all" || puzzleSessions.some((s) => s.id === sessionId) ? sessionId : "all";

  const scoped = useMemo(
    () => solves.filter((s) => s.puzzle === puzzle && (validSession === "all" || s.sessionId === validSession)),
    [solves, puzzle, validSession],
  );
  const filtered = useMemo(() => {
    if (range === "all") return scoped;
    const from = Date.now() - Number(range) * 86400000;
    return scoped.filter((s) => s.createdAt >= from);
  }, [scoped, range]);
  const sum = useMemo(() => summarize(filtered), [filtered]);
  const times = useMemo(() => filtered.map(effectiveTime), [filtered]);

  const f = (v: number | null, round = false) => formatTime(v, precision, { round });

  if (!loaded) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 py-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Statistics</h1>
          <p className="mt-1 text-[13px] text-muted">Track how your solving changes over time.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-label="Filters">
          <Menu
            ariaLabel="Puzzle"
            label={<span className="text-fg">{puzzleName(puzzle)}</span>}
            buttonClassName="bg-surface border border-line"
            items={PUZZLES.map((p) => ({
              key: p.id,
              label: p.name,
              hint: String(solves.filter((s) => s.puzzle === p.id).length || ""),
              selected: p.id === puzzle,
              onSelect: () => { setPuzzle(p.id); setSessionId("all"); },
            }))}
          />
          <Menu
            ariaLabel="Session"
            label={<span className="max-w-40 truncate text-fg">{validSession === "all" ? "All sessions" : puzzleSessions.find((s) => s.id === validSession)?.name}</span>}
            buttonClassName="bg-surface border border-line"
            items={[
              { key: "all", label: "All sessions", selected: validSession === "all", onSelect: () => setSessionId("all") },
              ...puzzleSessions.map((s) => ({ key: s.id, label: s.name, selected: s.id === validSession, onSelect: () => setSessionId(s.id) })),
            ]}
          />
          <Segmented label="Date range" value={range} onChange={setRange} options={RANGES} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-line px-6 py-20 text-center">
          <p className="text-[15px] font-medium text-fg">No {puzzleName(puzzle)} solves {range === "all" ? "yet" : "in this period"}</p>
          <p className="mt-2 max-w-sm text-[13px] text-muted">
            {range === "all" ? "Statistics appear here as soon as you record solves for this puzzle." : "Try a longer date range, or head back to the timer."}
          </p>
          <Button className="mt-6" size="sm" onClick={() => navigate("timer")}>Go to timer</Button>
        </div>
      ) : (
        <>
          <SummaryRow sum={sum} f={f} />

          <Section title="Progression" description="Every single with rolling averages, in solve order.">
            <ProgressionChart solves={filtered} precision={precision} />
          </Section>

          <div className="grid gap-x-12 lg:grid-cols-2">
            <Section title="Distribution" description={`${times.filter(Number.isFinite).length} non-DNF solves, grouped by time. Outliers fold into the end bars.`}>
              <DistributionChart times={times} />
            </Section>
            <Section title="Personal bests" description="Each time you set a new best single.">
              <PbHistory solves={filtered} precision={precision} />
            </Section>
          </div>

          <Section title="Activity" description="When you practise. Not affected by the date range.">
            <Activity solves={scoped} />
          </Section>

          <Section title="Session comparison" description={`${puzzleName(puzzle)} sessions within the selected period.`}>
            <SessionTable
              rows={puzzleSessions.map((s) => ({ id: s.id, name: s.name, sum: summarize(filtered.filter((x) => x.sessionId === s.id)) })).filter((r) => r.sum.count > 0)}
              f={f}
            />
          </Section>
        </>
      )}

      <Section title="All puzzles" description="Totals for every puzzle you've practised, within the selected period.">
        <PuzzleTable solves={solves} range={range} f={f} onPick={(p) => { setPuzzle(p); setSessionId("all"); window.scrollTo({ top: 0 }); }} />
      </Section>
    </div>
  );
}

function SummaryRow({ sum, f }: { sum: Summary; f: (v: number | null, r?: boolean) => string }) {
  const items = [
    { label: "Solves", value: String(sum.count), sub: sum.dnfs ? `${sum.dnfs} DNF` : undefined },
    { label: "Best single", value: f(sum.best), tone: "text-success" },
    { label: "Best Ao5", value: f(sum.ao5, true) },
    { label: "Best Ao12", value: f(sum.ao12, true) },
    { label: "Best Ao100", value: f(sum.ao100, true) },
    { label: "Mean", value: f(sum.mean, true) },
    { label: "Std. deviation", value: f(sum.sd, true), sub: sum.cv != null ? `${(sum.cv * 100).toFixed(1)}% of mean` : undefined },
    { label: "Practice time", value: formatDuration(sum.practice) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 pb-8 sm:grid-cols-4 lg:grid-cols-8">
      {items.map((it) => (
        <div key={it.label}>
          <dt className="text-[12px] text-fg-2">{it.label}</dt>
          <dd className={`tabular mt-1 text-lg font-semibold tracking-tight ${it.tone ?? "text-fg"}`}>{it.value}</dd>
          {it.sub && <dd className="mt-0.5 text-[12px] text-muted">{it.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

function SessionTable({ rows, f }: { rows: { id: string; name: string; sum: Summary }[]; f: (v: number | null, r?: boolean) => string }) {
  const bestMean = Math.min(...rows.map((r) => r.sum.mean ?? Infinity));
  const maxMean = Math.max(...rows.map((r) => r.sum.mean ?? 0));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13px]">
        <thead>
          <tr className="text-left text-2xs uppercase tracking-wider text-muted">
            <th className="pb-3 font-medium">Session</th>
            <th className="pb-3 text-right font-medium">Solves</th>
            <th className="pb-3 text-right font-medium">Best</th>
            <th className="pb-3 text-right font-medium">Best Ao5</th>
            <th className="pb-3 text-right font-medium">Best Ao12</th>
            <th className="pb-3 pl-6 font-medium">Mean</th>
            <th className="pb-3 text-right font-medium">Std. dev.</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-line">
              <td className="py-2.5 font-medium text-fg">{r.name}</td>
              <td className="py-2.5 text-right text-fg-2">{r.sum.count}</td>
              <td className="py-2.5 text-right text-fg-2">{f(r.sum.best)}</td>
              <td className="py-2.5 text-right text-fg-2">{f(r.sum.ao5, true)}</td>
              <td className="py-2.5 text-right text-fg-2">{f(r.sum.ao12, true)}</td>
              <td className="py-2.5 pl-6">
                <div className="flex items-center gap-3">
                  <span className={`w-16 ${r.sum.mean === bestMean ? "text-fg" : "text-fg-2"}`}>{f(r.sum.mean, true)}</span>
                  <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-elevated sm:block" aria-hidden>
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${maxMean ? ((r.sum.mean ?? 0) / maxMean) * 100 : 0}%` }} />
                  </span>
                </div>
              </td>
              <td className="py-2.5 text-right text-fg-2">{f(r.sum.sd, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PuzzleTable({ solves, range, f, onPick }: { solves: Solve[]; range: Range; f: (v: number | null, r?: boolean) => string; onPick: (p: PuzzleId) => void }) {
  const from = range === "all" ? 0 : Date.now() - Number(range) * 86400000;
  const rows = PUZZLES.map((p) => ({ p, sum: summarize(solves.filter((s) => s.puzzle === p.id && s.createdAt >= from)) })).filter((r) => r.sum.count > 0);
  if (!rows.length) return <p className="text-[13px] text-muted">Nothing recorded in this period.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13px]">
        <thead>
          <tr className="text-left text-2xs uppercase tracking-wider text-muted">
            <th className="pb-3 font-medium">Puzzle</th>
            <th className="pb-3 text-right font-medium">Solves</th>
            <th className="pb-3 text-right font-medium">Best</th>
            <th className="pb-3 text-right font-medium">Best Ao5</th>
            <th className="pb-3 text-right font-medium">Mean</th>
            <th className="pb-3 text-right font-medium">Practice</th>
            <th className="pb-3 text-right font-medium">Last solve</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {rows.map(({ p, sum }) => (
            <tr key={p.id} className="border-t border-line">
              <td className="py-2.5">
                <button type="button" onClick={() => onPick(p.id)} className="font-medium text-fg hover:text-accent">{p.name}</button>
              </td>
              <td className="py-2.5 text-right text-fg-2">{sum.count}</td>
              <td className="py-2.5 text-right text-fg-2">{f(sum.best)}</td>
              <td className="py-2.5 text-right text-fg-2">{f(sum.ao5, true)}</td>
              <td className="py-2.5 text-right text-fg-2">{f(sum.mean, true)}</td>
              <td className="py-2.5 text-right text-fg-2">{formatDuration(sum.practice)}</td>
              <td className="py-2.5 text-right text-muted">{relativeTime(sum.last)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
