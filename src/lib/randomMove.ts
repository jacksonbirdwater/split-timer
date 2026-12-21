import type { PuzzleId } from "./puzzles";

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(a: readonly T[]): T => a[rand(a.length)];

/**
 * Random-move NxN scramble in WCA notation. A move may not repeat a
 * (face, depth) already used since the last change of axis, which rules out
 * trivial cancellations such as R L R'.
 */
export function nxnScramble(n: number, length: number): string {
  const axes = [["U", "D"], ["R", "L"], ["F", "B"]] as const;
  const maxDepth = Math.floor(n / 2);
  const suffixes = ["", "'", "2"];
  const moves: string[] = [];
  let lastAxis = -1;
  let used = new Set<string>();
  while (moves.length < length) {
    const axis = rand(3);
    const face = rand(2);
    const depth = 1 + rand(maxDepth);
    const key = `${face}-${depth}`;
    if (axis === lastAxis) {
      if (used.has(key)) continue;
      // On even cubes the two deepest moves on opposite faces overlap the same slice set.
      if (n % 2 === 0 && depth === maxDepth && used.has(`${1 - face}-${depth}`)) continue;
    } else {
      used = new Set();
      lastAxis = axis;
    }
    used.add(key);
    const f = axes[axis][face];
    const name = depth === 1 ? f : depth === 2 ? `${f}w` : `${depth}${f}w`;
    moves.push(name + pick(suffixes));
  }
  return moves.join(" ");
}

function pyraScramble(): string {
  const faces = ["U", "L", "R", "B"];
  const moves: string[] = [];
  let last = "";
  while (moves.length < 10) {
    const f = pick(faces);
    if (f === last) continue;
    last = f;
    moves.push(f + pick(["", "'"]));
  }
  for (const tip of ["u", "l", "r", "b"]) {
    const r = rand(3);
    if (r) moves.push(tip + (r === 2 ? "'" : ""));
  }
  return moves.join(" ");
}

function skewbScramble(): string {
  const faces = ["R", "U", "L", "B"];
  const moves: string[] = [];
  let last = "";
  while (moves.length < 11) {
    const f = pick(faces);
    if (f === last) continue;
    last = f;
    moves.push(f + pick(["", "'"]));
  }
  return moves.join(" ");
}

function megaminxScramble(): string {
  const lines: string[] = [];
  for (let l = 0; l < 7; l++) {
    const m: string[] = [];
    for (let i = 0; i < 10; i++) m.push((i % 2 ? "D" : "R") + pick(["++", "--"]));
    m.push(pick(["U", "U'"]));
    lines.push(m.join(" "));
  }
  return lines.join("\n");
}

function clockScramble(): string {
  const amt = () => {
    const v = rand(12) - 5;
    return `${Math.abs(v)}${v < 0 ? "-" : "+"}`;
  };
  const a = ["UR", "DR", "DL", "UL", "U", "R", "D", "L", "ALL"].map((p) => p + amt());
  const b = ["U", "R", "D", "L", "ALL"].map((p) => p + amt());
  const pins = ["UR", "DR", "DL", "UL"].filter(() => Math.random() < 0.5);
  return [...a, "y2", ...b, ...pins].join(" ");
}

/**
 * Offline/fallback generator. Square-1 has no fallback because a valid
 * random-move sequence requires full shape tracking; it always uses cubing.js.
 */
export function fallbackScramble(puzzle: PuzzleId, length?: number): string | null {
  switch (puzzle) {
    case "222": return nxnScramble(2, length ?? 11);
    case "333": return nxnScramble(3, length ?? 20);
    case "444": return nxnScramble(4, length ?? 40);
    case "555": return nxnScramble(5, length ?? 60);
    case "666": return nxnScramble(6, length ?? 80);
    case "777": return nxnScramble(7, length ?? 100);
    case "pyram": return pyraScramble();
    case "skewb": return skewbScramble();
    case "minx": return megaminxScramble();
    case "clock": return clockScramble();
    default: return null;
  }
}
