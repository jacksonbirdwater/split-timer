import type { Penalty, Solve } from "./types";

export const DNF = Infinity;

/** Time used for statistics: raw + penalty, or Infinity for DNF. */
export function effectiveTime(s: Pick<Solve, "time" | "penalty">): number {
  if (s.penalty === "dnf") return DNF;
  return s.penalty === "plus2" ? s.time + 2000 : s.time;
}

/**
 * Format milliseconds. Singles are truncated (WCA style); averages pass
 * `round: true` so they are rounded to the displayed precision.
 */
export function formatTime(ms: number | null | undefined, precision: 2 | 3 = 2, opts: { round?: boolean } = {}): string {
  if (ms == null || Number.isNaN(ms)) return "–";
  if (!Number.isFinite(ms)) return "DNF";
  const unit = precision === 3 ? 1 : 10;
  const units = opts.round ? Math.round(ms / unit) : Math.floor(ms / unit + 1e-9);
  const perSec = 1000 / unit;
  const frac = units % perSec;
  const totalSec = Math.floor(units / perSec);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const fracStr = String(frac).padStart(precision, "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${fracStr}`;
  if (m > 0) return `${m}:${String(s).padStart(2, "0")}.${fracStr}`;
  return `${s}.${fracStr}`;
}

export function formatSolve(s: Pick<Solve, "time" | "penalty">, precision: 2 | 3 = 2): string {
  if (s.penalty === "dnf") return "DNF";
  const t = formatTime(effectiveTime(s), precision);
  return s.penalty === "plus2" ? `${t}+` : t;
}

/** Human duration, e.g. "3h 12m" — for practice totals. */
export function formatDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 1) return `${Math.round(ms / 1000)}s`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

export interface ParsedTime {
  time: number;
  penalty: Penalty;
}

/**
 * Parse a manually typed time.
 * Accepts "12.34", "1:02.34", "1:02:03.45", digit-only "1234" (=12.34, "10234" = 1:02.34),
 * and penalties: "DNF", "DNF(12.34)", "12.34+", "+2 12.34".
 */
export function parseTimeInput(raw: string): ParsedTime | null {
  let str = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (!str) return null;
  let penalty: Penalty = "none";
  const dnf = str.match(/^dnf(?:\((.*)\))?$/);
  if (dnf) {
    if (!dnf[1]) return { time: 0, penalty: "dnf" };
    str = dnf[1];
    penalty = "dnf";
  } else if (str.endsWith("+2") || str.startsWith("+2")) {
    penalty = "plus2";
    str = str.endsWith("+2") ? str.slice(0, -2) : str.slice(2);
  } else if (str.endsWith("+")) {
    penalty = "plus2";
    str = str.slice(0, -1);
  }
  let ms: number | null = null;
  if (/^\d+$/.test(str)) {
    // csTimer-style digit entry: last two digits are centiseconds.
    const padded = str.padStart(3, "0");
    const cs = Number(padded.slice(-2));
    const rest = padded.slice(0, -2);
    const sec = Number(rest.slice(-2) || 0);
    const min = Number(rest.slice(0, -2) || 0);
    if (rest.length > 2 && sec >= 60) return null;
    ms = (min * 60 + sec) * 1000 + cs * 10;
  } else if (/^(\d+:){0,2}\d+(\.\d{1,3})?$/.test(str)) {
    const parts = str.split(":");
    const secPart = Number(parts.pop());
    let total = secPart;
    let mult = 60;
    for (let i = parts.length - 1; i >= 0; i--) {
      total += Number(parts[i]) * mult;
      mult *= 60;
    }
    if (parts.length && secPart >= 60) return null;
    ms = Math.round(total * 1000);
  }
  if (ms == null || !Number.isFinite(ms) || ms <= 0 || ms > 24 * 3600 * 1000) return null;
  return { time: ms, penalty };
}
