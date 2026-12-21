export type PuzzleId =
  | "222" | "333" | "444" | "555" | "666" | "777"
  | "pyram" | "minx" | "skewb" | "sq1" | "clock";

export interface PuzzleDef {
  id: PuzzleId;
  name: string;
  /** cubing.js twisty-player puzzle id */
  twisty: string;
  /** Uses our own random-move generator, so the length is configurable. */
  randomMoveLength?: number;
}

export const PUZZLES: PuzzleDef[] = [
  { id: "222", name: "2×2", twisty: "2x2x2" },
  { id: "333", name: "3×3", twisty: "3x3x3" },
  { id: "444", name: "4×4", twisty: "4x4x4" },
  { id: "555", name: "5×5", twisty: "5x5x5", randomMoveLength: 60 },
  { id: "666", name: "6×6", twisty: "6x6x6", randomMoveLength: 80 },
  { id: "777", name: "7×7", twisty: "7x7x7", randomMoveLength: 100 },
  { id: "pyram", name: "Pyraminx", twisty: "pyraminx" },
  { id: "minx", name: "Megaminx", twisty: "megaminx" },
  { id: "skewb", name: "Skewb", twisty: "skewb" },
  { id: "sq1", name: "Square-1", twisty: "square1" },
  { id: "clock", name: "Clock", twisty: "clock" },
];

export const PUZZLE_MAP = Object.fromEntries(PUZZLES.map((p) => [p.id, p])) as Record<PuzzleId, PuzzleDef>;

export function isPuzzleId(v: unknown): v is PuzzleId {
  return typeof v === "string" && v in PUZZLE_MAP;
}

export function puzzleName(id: PuzzleId): string {
  return PUZZLE_MAP[id]?.name ?? id;
}
