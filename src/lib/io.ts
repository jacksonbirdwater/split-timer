import { uid } from "./id";
import { isPuzzleId, puzzleName, type PuzzleId } from "./puzzles";
import { formatSolve } from "./time";
import type { Penalty, Session, Solve } from "./types";

export function download(filename: string, content: string, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "session";
}

export function solvesToCsv(solves: Solve[], sessions: Session[]): string {
  const name = new Map(sessions.map((s) => [s.id, s.name]));
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [["No.", "Session", "Puzzle", "Time", "Raw (ms)", "Penalty", "Scramble", "Date", "Note"].join(",")];
  solves.forEach((s, i) =>
    rows.push([
      i + 1,
      esc(name.get(s.sessionId) ?? ""),
      esc(puzzleName(s.puzzle)),
      formatSolve(s, 3),
      s.time,
      s.penalty,
      esc(s.scramble.replace(/\n/g, " ")),
      new Date(s.createdAt).toISOString(),
      esc(s.note),
    ].join(",")),
  );
  return rows.join("\n");
}

const CSTIMER_TYPES: Record<string, PuzzleId> = {
  "333": "333", "222so": "222", "444wca": "444", "555wca": "555", "666wca": "666", "777wca": "777",
  pyrso: "pyram", mgmp: "minx", skbso: "skewb", sqrs: "sq1", clkwca: "clock",
};

/** Parse either a split. export or a csTimer export file. */
export function parseImport(text: string): { sessions: Session[]; solves: Solve[]; source: string } {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  if (data?.app === "split" && Array.isArray(data.sessions) && Array.isArray(data.solves)) {
    const sessions: Session[] = data.sessions.filter((s: any) => s?.id && isPuzzleId(s.puzzle)).map((s: any) => ({
      id: String(s.id), name: String(s.name ?? "Session"), puzzle: s.puzzle,
      createdAt: Number(s.createdAt) || Date.now(), updatedAt: Number(s.updatedAt) || Date.now(), deleted: !!s.deleted,
    }));
    const ids = new Set(sessions.map((s) => s.id));
    const solves: Solve[] = data.solves
      .filter((s: any) => s?.id && ids.has(s.sessionId) && Number.isFinite(Number(s.time)))
      .map((s: any) => ({
        id: String(s.id), sessionId: String(s.sessionId), puzzle: isPuzzleId(s.puzzle) ? s.puzzle : "333",
        time: Number(s.time), penalty: (["none", "plus2", "dnf"].includes(s.penalty) ? s.penalty : "none") as Penalty,
        scramble: String(s.scramble ?? ""), note: String(s.note ?? ""),
        createdAt: Number(s.createdAt) || Date.now(), updatedAt: Number(s.updatedAt) || Date.now(), deleted: !!s.deleted,
      }));
    return { sessions, solves, source: "split." };
  }
  // csTimer: { session1: [[[penalty, ms], scramble, comment, unixSeconds], ...], properties: { sessionData: "{...}" } }
  const keys = Object.keys(data ?? {}).filter((k) => /^session\d+$/.test(k));
  if (keys.length) {
    let meta: Record<string, any> = {};
    try {
      const raw = data.properties?.sessionData;
      meta = typeof raw === "string" ? JSON.parse(raw) : raw ?? {};
    } catch { /* names are optional */ }
    const sessions: Session[] = [];
    const solves: Solve[] = [];
    const now = Date.now();
    for (const k of keys) {
      const list = Array.isArray(data[k]) ? data[k] : [];
      if (!list.length) continue;
      const n = k.replace("session", "");
      const m = meta[n] ?? {};
      const puzzle = CSTIMER_TYPES[m.opt?.scrType ?? "333"] ?? "333";
      const sid = uid();
      const firstTs = Number(list[0]?.[3]) * 1000 || now;
      sessions.push({ id: sid, name: String(m.name ?? `csTimer ${n}`), puzzle, createdAt: firstTs, updatedAt: now });
      for (const r of list) {
        const [pen, ms] = Array.isArray(r?.[0]) ? r[0] : [0, NaN];
        if (!Number.isFinite(Number(ms))) continue;
        solves.push({
          id: uid(), sessionId: sid, puzzle, time: Number(ms),
          penalty: pen === -1 ? "dnf" : pen === 2000 ? "plus2" : "none",
          scramble: String(r[1] ?? ""), note: String(r[2] ?? ""),
          createdAt: Number(r[3]) * 1000 || now, updatedAt: now,
        });
      }
    }
    if (!solves.length) throw new Error("No solves found in this csTimer export.");
    return { sessions, solves, source: "csTimer" };
  }
  throw new Error("Unrecognised file. Import a split. or csTimer export.");
}
