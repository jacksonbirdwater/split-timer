import { ls } from "../lib/safeStorage";
import { create } from "zustand";
import { persistent, storage } from "../db/db";
import { uid } from "../lib/id";
import { PUZZLE_MAP, puzzleName, type PuzzleId } from "../lib/puzzles";
import { nextScramble } from "../lib/scramble";
import type { Penalty, Session, Solve } from "../lib/types";
import { getSettings } from "./settings";
import { toast } from "./toast";

const CURRENT_KEY = "split.currentSession";

type Listener = () => void;
const listeners = new Set<Listener>();
/** Subscribe to local mutations (used by cloud sync). */
export function onLocalChange(cb: Listener) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const changed = () => listeners.forEach((l) => l());

const byCreated = (a: { createdAt: number }, b: { createdAt: number }) => a.createdAt - b.createdAt;

export interface ExportBundle {
  app: "split";
  version: 1;
  exportedAt: number;
  sessions: Session[];
  solves: Solve[];
}

interface DataState {
  ready: boolean;
  sessions: Session[];
  currentSessionId: string;
  solves: Solve[];
  /** Increments on every data change so derived views can reload. */
  version: number;
  scramble: string | null;
  scrambleError: string | null;
  /** Solve recorded most recently in this visit; drives post-solve quick actions. */
  lastSolveId: string | null;

  init: () => Promise<void>;
  reload: () => Promise<void>;
  switchSession: (id: string) => Promise<void>;
  createSession: (puzzle: PuzzleId, name?: string) => Promise<string>;
  renameSession: (id: string, name: string) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  setPuzzle: (puzzle: PuzzleId) => Promise<void>;
  newScramble: () => Promise<void>;
  setScramble: (s: string) => void;
  addSolve: (s: { time: number; penalty: Penalty; scramble?: string; note?: string; createdAt?: number }) => Promise<Solve>;
  updateSolve: (id: string, patch: Partial<Pick<Solve, "time" | "penalty" | "note" | "scramble">>) => Promise<void>;
  deleteSolve: (id: string, opts?: { silent?: boolean }) => Promise<void>;
  restoreSolve: (id: string) => Promise<void>;
  undoLastSolve: () => Promise<void>;
  importBundle: (b: Pick<ExportBundle, "sessions" | "solves">) => Promise<{ sessions: number; solves: number }>;
  exportBundle: (sessionId?: string) => Promise<ExportBundle>;
  clearAll: () => Promise<void>;
}

let scrambleToken = 0;

export const useData = create<DataState>((set, get) => {
  const current = () => get().sessions.find((s) => s.id === get().currentSessionId);

  async function loadSolves(sessionId: string) {
    const solves = (await storage.solvesForSession(sessionId)).filter((s) => !s.deleted).sort(byCreated);
    set({ solves });
  }

  async function touchSession(id: string) {
    const s = get().sessions.find((x) => x.id === id);
    if (!s) return;
    const next = { ...s, updatedAt: Date.now() };
    await storage.putSession(next);
    set({ sessions: get().sessions.map((x) => (x.id === id ? next : x)) });
  }

  const bump = () => {
    set({ version: get().version + 1 });
    changed();
  };

  return {
    ready: false,
    sessions: [],
    currentSessionId: "",
    solves: [],
    version: 0,
    scramble: null,
    scrambleError: null,
    lastSolveId: null,

    async init() {
      await get().reload();
      if (!persistent) toast("This browser is blocking storage. Solves will be kept until you close the tab, so export them before leaving.", { tone: "error" }, 10000);
      set({ ready: true });
      void get().newScramble();
    },

    async reload() {
      let sessions = (await storage.allSessions()).filter((s) => !s.deleted).sort(byCreated);
      if (!sessions.length) {
        const now = Date.now();
        const s: Session = { id: uid(), name: "Session 1", puzzle: "333", createdAt: now, updatedAt: now };
        await storage.putSession(s);
        sessions = [s];
      }
      const stored = ls.get(CURRENT_KEY);
      const prev = get().currentSessionId;
      const id = [prev, stored].find((x) => x && sessions.some((s) => s.id === x)) ?? sessions[sessions.length - 1].id;
      const puzzleChanged = sessions.find((s) => s.id === id)?.puzzle !== current()?.puzzle;
      set({ sessions, currentSessionId: id });
      ls.set(CURRENT_KEY, id);
      await loadSolves(id);
      set({ version: get().version + 1 });
      if (get().ready && puzzleChanged) void get().newScramble();
    },

    async switchSession(id) {
      if (id === get().currentSessionId) return;
      const prevPuzzle = current()?.puzzle;
      set({ currentSessionId: id, lastSolveId: null });
      ls.set(CURRENT_KEY, id);
      await loadSolves(id);
      set({ version: get().version + 1 });
      if (current()?.puzzle !== prevPuzzle) void get().newScramble();
    },

    async createSession(puzzle, name) {
      const now = Date.now();
      const count = get().sessions.filter((s) => s.puzzle === puzzle).length;
      const s: Session = {
        id: uid(),
        name: name?.trim() || (puzzle === "333" ? `Session ${count + 1}` : `${puzzleName(puzzle)} ${count + 1}`),
        puzzle,
        createdAt: now,
        updatedAt: now,
      };
      await storage.putSession(s);
      set({ sessions: [...get().sessions, s] });
      await get().switchSession(s.id);
      bump();
      return s.id;
    },

    async renameSession(id, name) {
      const s = get().sessions.find((x) => x.id === id);
      if (!s || !name.trim()) return;
      const next = { ...s, name: name.trim(), updatedAt: Date.now() };
      await storage.putSession(next);
      set({ sessions: get().sessions.map((x) => (x.id === id ? next : x)) });
      bump();
    },

    async deleteSession(id) {
      const s = get().sessions.find((x) => x.id === id);
      if (!s) return;
      const now = Date.now();
      const solves = (await storage.solvesForSession(id)).map((x) => ({ ...x, deleted: true, updatedAt: now }));
      await storage.bulkPut([{ ...s, deleted: true, updatedAt: now }], solves);
      const rest = get().sessions.filter((x) => x.id !== id);
      set({ sessions: rest });
      if (get().currentSessionId === id) {
        const fallback = [...rest].sort((a, b) => b.updatedAt - a.updatedAt).find((x) => x.puzzle === s.puzzle) ?? [...rest].sort((a, b) => b.updatedAt - a.updatedAt)[0];
        if (fallback) await get().switchSession(fallback.id);
        else {
          set({ currentSessionId: "" });
          await get().createSession(s.puzzle, "Session 1");
        }
      }
      bump();
    },

    async setPuzzle(puzzle) {
      if (current()?.puzzle === puzzle) return;
      const existing = get().sessions.filter((s) => s.puzzle === puzzle).sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (existing) await get().switchSession(existing.id);
      else await get().createSession(puzzle);
    },

    async newScramble() {
      const s = current();
      if (!s) return;
      const token = ++scrambleToken;
      set({ scramble: null, scrambleError: null });
      const len = PUZZLE_MAP[s.puzzle].randomMoveLength
        ? getSettings().scrambleLength[s.puzzle as "555"]
        : undefined;
      try {
        const scr = await nextScramble(s.puzzle, len);
        if (token === scrambleToken) set({ scramble: scr });
      } catch {
        if (token === scrambleToken) set({ scrambleError: "Couldn't generate a scramble." });
      }
    },

    setScramble(scramble) {
      scrambleToken++;
      set({ scramble, scrambleError: null });
    },

    async addSolve({ time, penalty, scramble, note, createdAt }) {
      const s = current();
      if (!s) throw new Error("No session");
      const now = Date.now();
      const solve: Solve = {
        id: uid(),
        sessionId: s.id,
        puzzle: s.puzzle,
        time: Math.max(0, Math.round(time)),
        penalty,
        scramble: scramble ?? get().scramble ?? "",
        note: note ?? "",
        createdAt: createdAt ?? now,
        updatedAt: now,
      };
      await storage.putSolve(solve);
      set({ solves: [...get().solves, solve].sort(byCreated), lastSolveId: solve.id });
      await touchSession(s.id);
      bump();
      if (scramble === undefined) void get().newScramble();
      return solve;
    },

    async updateSolve(id, patch) {
      const s = get().solves.find((x) => x.id === id) ?? (await storage.getSolve(id));
      if (!s) return;
      const next = { ...s, ...patch, updatedAt: Date.now() };
      await storage.putSolve(next);
      set({ solves: get().solves.map((x) => (x.id === id ? next : x)) });
      bump();
    },

    async deleteSolve(id, opts) {
      const s = get().solves.find((x) => x.id === id) ?? (await storage.getSolve(id));
      if (!s) return;
      await storage.putSolve({ ...s, deleted: true, updatedAt: Date.now() });
      set({
        solves: get().solves.filter((x) => x.id !== id),
        lastSolveId: get().lastSolveId === id ? null : get().lastSolveId,
      });
      bump();
      if (!opts?.silent) toast("Solve deleted", { action: { label: "Undo", run: () => void get().restoreSolve(id) } }, 6000);
    },

    async restoreSolve(id) {
      const s = await storage.getSolve(id);
      if (!s) return;
      const next = { ...s, deleted: false, updatedAt: Date.now() };
      await storage.putSolve(next);
      if (next.sessionId === get().currentSessionId) set({ solves: [...get().solves, next].sort(byCreated) });
      bump();
    },

    async undoLastSolve() {
      const last = get().solves[get().solves.length - 1];
      if (!last) return;
      await get().deleteSolve(last.id, { silent: true });
      // Give the user the same scramble back so they can redo the attempt.
      if (last.scramble) get().setScramble(last.scramble);
      toast("Last solve removed", {
        action: { label: "Undo", run: () => void get().restoreSolve(last.id).then(() => get().newScramble()) },
      }, 6000);
    },

    async importBundle(b) {
      const [sessions, solves] = await Promise.all([storage.allSessions(), storage.allSolves()]);
      const sMap = new Map(sessions.map((s) => [s.id, s]));
      const vMap = new Map(solves.map((s) => [s.id, s]));
      const inSessions = b.sessions.filter((s) => !sMap.has(s.id) || sMap.get(s.id)!.updatedAt < s.updatedAt);
      const inSolves = b.solves.filter((s) => !vMap.has(s.id) || vMap.get(s.id)!.updatedAt < s.updatedAt);
      await storage.bulkPut(inSessions, inSolves);
      await get().reload();
      bump();
      return { sessions: inSessions.filter((s) => !s.deleted).length, solves: inSolves.filter((s) => !s.deleted).length };
    },

    async exportBundle(sessionId) {
      let sessions = (await storage.allSessions()).filter((s) => !s.deleted);
      let solves = (await storage.allSolves()).filter((s) => !s.deleted);
      if (sessionId) {
        sessions = sessions.filter((s) => s.id === sessionId);
        solves = solves.filter((s) => s.sessionId === sessionId);
      }
      return { app: "split", version: 1, exportedAt: Date.now(), sessions, solves: solves.sort(byCreated) };
    },

    async clearAll() {
      await storage.clear();
      ls.remove(CURRENT_KEY);
      set({ currentSessionId: "", lastSolveId: null });
      await get().reload();
      void get().newScramble();
      bump();
    },
  };
});

export const useCurrentSession = () => useData((s) => s.sessions.find((x) => x.id === s.currentSessionId));
