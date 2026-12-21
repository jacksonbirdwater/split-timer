import { bestAverage, best, mean, stdDev } from "./stats";
import { effectiveTime } from "./time";
import type { Solve } from "./types";

export interface Summary {
  count: number;
  best: number | null;
  mean: number | null;
  ao5: number | null;
  ao12: number | null;
  ao100: number | null;
  sd: number | null;
  /** Coefficient of variation (σ / mean), lower = more consistent. */
  cv: number | null;
  practice: number;
  dnfs: number;
  last: number | null;
}

export function summarize(solves: Solve[]): Summary {
  const t = solves.map(effectiveTime);
  const m = mean(t);
  const sd = stdDev(t);
  return {
    count: t.length,
    best: best(t),
    mean: m,
    ao5: bestAverage(t, 5)?.value ?? null,
    ao12: bestAverage(t, 12)?.value ?? null,
    ao100: bestAverage(t, 100)?.value ?? null,
    sd,
    cv: sd != null && m ? sd / m : null,
    practice: solves.reduce((a, s) => a + s.time, 0),
    dnfs: solves.filter((s) => s.penalty === "dnf").length,
    last: solves.length ? Math.max(...solves.map((s) => s.createdAt)) : null,
  };
}

export function relativeTime(ts: number | null): string {
  if (ts == null) return "Never";
  const diff = Date.now() - ts;
  const min = Math.round(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { dateStyle: "medium" });
}
