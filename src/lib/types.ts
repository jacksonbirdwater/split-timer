import type { PuzzleId } from "./puzzles";

export type Penalty = "none" | "plus2" | "dnf";

export interface Solve {
  id: string;
  sessionId: string;
  puzzle: PuzzleId;
  /** Raw elapsed time in milliseconds, before penalties. */
  time: number;
  penalty: Penalty;
  scramble: string;
  note: string;
  createdAt: number;
  updatedAt: number;
  /** Soft-delete marker (kept so deletions can sync and be undone). */
  deleted?: boolean;
}

export interface Session {
  id: string;
  name: string;
  puzzle: PuzzleId;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
}
