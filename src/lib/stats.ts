/**
 * Statistics on effective times (ms, Infinity = DNF).
 * WCA-style trimmed averages: for an average of N >= 5, the best and worst
 * ceil(5% of N) results are removed and the rest are averaged. If more DNFs
 * remain than can be trimmed, the average is DNF. Mean of 3 is untrimmed.
 */

export function trimCount(n: number): number {
  return n < 5 ? 0 : Math.ceil(n * 0.05);
}

/** Average of exactly the given window. Returns Infinity for DNF averages. */
export function averageOf(times: number[]): number | null {
  const n = times.length;
  if (n === 0) return null;
  const trim = trimCount(n);
  const sorted = [...times].sort((a, b) => a - b);
  const kept = sorted.slice(trim, n - trim);
  let sum = 0;
  for (const t of kept) {
    if (!Number.isFinite(t)) return Infinity;
    sum += t;
  }
  return sum / kept.length;
}

/** Average of the most recent n solves, or null if not enough solves. */
export function currentAverage(times: number[], n: number): number | null {
  if (times.length < n) return null;
  return averageOf(times.slice(-n));
}

/** Rolling aoN for every index (null until the window fills). */
export function rollingAverage(times: number[], n: number): (number | null)[] {
  const out: (number | null)[] = new Array(times.length).fill(null);
  for (let i = n - 1; i < times.length; i++) out[i] = averageOf(times.slice(i - n + 1, i + 1));
  return out;
}

/** Best aoN across the series; `index` is the last solve of the window. */
export function bestAverage(times: number[], n: number): { value: number; index: number } | null {
  if (times.length < n) return null;
  let best: { value: number; index: number } | null = null;
  const roll = rollingAverage(times, n);
  roll.forEach((v, i) => {
    if (v == null) return;
    if (!best || v < best.value) best = { value: v, index: i };
  });
  return best;
}

/** Arithmetic mean of non-DNF results. */
export function mean(times: number[]): number | null {
  const ok = times.filter(Number.isFinite);
  if (!ok.length) return null;
  return ok.reduce((a, b) => a + b, 0) / ok.length;
}

export function best(times: number[]): number | null {
  if (!times.length) return null;
  return Math.min(...times);
}

export function worst(times: number[]): number | null {
  if (!times.length) return null;
  return Math.max(...times);
}

/** Population standard deviation of non-DNF results. */
export function stdDev(times: number[]): number | null {
  const ok = times.filter(Number.isFinite);
  if (ok.length < 2) return null;
  const m = ok.reduce((a, b) => a + b, 0) / ok.length;
  return Math.sqrt(ok.reduce((a, t) => a + (t - m) ** 2, 0) / ok.length);
}

/** Indices where a new best single was set (strict improvement). */
export function pbIndices(times: number[]): number[] {
  const out: number[] = [];
  let cur = Infinity;
  times.forEach((t, i) => {
    if (Number.isFinite(t) && t < cur) {
      cur = t;
      out.push(i);
    }
  });
  return out;
}

/** Indices (within the window) of the trimmed best/worst results. */
export function trimmedIndices(times: number[]): Set<number> {
  const trim = trimCount(times.length);
  const order = times.map((t, i) => ({ t, i })).sort((a, b) => a.t - b.t || a.i - b.i);
  const s = new Set<number>();
  order.slice(0, trim).forEach((o) => s.add(o.i));
  order.slice(order.length - trim).forEach((o) => s.add(o.i));
  return s;
}

export interface Bin {
  start: number;
  end: number;
  count: number;
}

/** Histogram of non-DNF times using "nice" bin widths. */
export function histogram(times: number[], targetBins = 16): Bin[] {
  const ok = times.filter(Number.isFinite).sort((a, b) => a - b);
  if (!ok.length) return [];
  // Ignore extreme outliers (beyond 1.5 IQR) when choosing the range.
  const q = (p: number) => ok[Math.min(ok.length - 1, Math.floor(p * (ok.length - 1)))];
  const iqr = q(0.75) - q(0.25);
  const lo = Math.max(ok[0], q(0.25) - 1.5 * iqr);
  const hi = Math.min(ok[ok.length - 1], q(0.75) + 1.5 * iqr);
  const span = Math.max(hi - lo, 100);
  const nice = [10, 20, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, 120000, 300000];
  const width = nice.find((w) => span / w <= targetBins) ?? 600000;
  const start = Math.floor(lo / width) * width;
  const count = Math.max(1, Math.ceil((hi - start + 1) / width));
  const bins: Bin[] = Array.from({ length: count }, (_, i) => ({ start: start + i * width, end: start + (i + 1) * width, count: 0 }));
  for (const t of ok) {
    const i = Math.min(count - 1, Math.max(0, Math.floor((t - start) / width)));
    bins[i].count++;
  }
  return bins;
}
