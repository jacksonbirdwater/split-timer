import { PUZZLE_MAP, type PuzzleId } from "./puzzles";
import { fallbackScramble, nxnScramble } from "./randomMove";

/**
 * Scrambles for WCA puzzles come from cubing.js (random-state for 2×2–4×4,
 * Pyraminx, Skewb, Square-1, Clock; WCA random-move for Megaminx).
 * 5×5–7×7 use our own random-move generator so length is configurable.
 * One scramble per puzzle is pre-generated so "next" is instant.
 */

type Gen = (puzzle: PuzzleId, length?: number) => Promise<string>;

let cubingLoad: Promise<typeof import("cubing/scramble")> | null = null;

async function generate(puzzle: PuzzleId, length?: number): Promise<string> {
  const def = PUZZLE_MAP[puzzle];
  if (def.randomMoveLength) {
    const n = Number(puzzle[0]);
    return nxnScramble(n, length ?? def.randomMoveLength);
  }
  try {
    cubingLoad ??= import("cubing/scramble");
    const mod = await cubingLoad;
    const alg = await withTimeout(mod.randomScrambleForEvent(puzzle), 20000);
    return alg.toString();
  } catch (err) {
    const fb = fallbackScramble(puzzle);
    if (fb) return fb;
    throw err;
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Scramble generation timed out")), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const queue = new Map<string, Promise<string>>();
const key = (p: PuzzleId, len?: number) => `${p}:${len ?? ""}`;

export const nextScramble: Gen = (puzzle, length) => {
  const k = key(puzzle, length);
  const pending = queue.get(k);
  queue.delete(k);
  const result = pending ?? generate(puzzle, length);
  // Pre-generate the following scramble once this one resolves.
  result.then(
    () => { if (!queue.has(k)) { const p = generate(puzzle, length); p.catch(() => queue.delete(k)); queue.set(k, p); } },
    () => {},
  );
  return result;
};
