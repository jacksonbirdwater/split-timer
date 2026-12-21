import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Session, Solve } from "../lib/types";

interface SplitDB extends DBSchema {
  sessions: { key: string; value: Session };
  solves: { key: string; value: Solve; indexes: { bySession: string } };
}

let dbp: Promise<IDBPDatabase<SplitDB>> | null = null;

function db() {
  dbp ??= openDB<SplitDB>("split", 1, {
    upgrade(d) {
      d.createObjectStore("sessions", { keyPath: "id" });
      const s = d.createObjectStore("solves", { keyPath: "id" });
      s.createIndex("bySession", "sessionId");
    },
  });
  return dbp;
}

type Storage = typeof idbStorage;

const idbStorage = {
  /** Includes soft-deleted records (needed for sync). */
  async allSessions(): Promise<Session[]> {
    return (await db()).getAll("sessions");
  },
  async allSolves(): Promise<Solve[]> {
    return (await db()).getAll("solves");
  },
  async solvesForSession(sessionId: string): Promise<Solve[]> {
    return (await db()).getAllFromIndex("solves", "bySession", sessionId);
  },
  async getSolve(id: string) {
    return (await db()).get("solves", id);
  },
  async putSession(s: Session) {
    await (await db()).put("sessions", s);
  },
  async putSolve(s: Solve) {
    await (await db()).put("solves", s);
  },
  async bulkPut(sessions: Session[], solves: Solve[]) {
    const tx = (await db()).transaction(["sessions", "solves"], "readwrite");
    for (const s of sessions) tx.objectStore("sessions").put(s);
    for (const s of solves) tx.objectStore("solves").put(s);
    await tx.done;
  },
  async clear() {
    const tx = (await db()).transaction(["sessions", "solves"], "readwrite");
    await Promise.all([tx.objectStore("sessions").clear(), tx.objectStore("solves").clear(), tx.done]);
  },
};

/** In-memory stand-in used when IndexedDB is unavailable; data lasts for this visit only. */
function memoryStorage(): Storage {
  const sessions = new Map<string, Session>();
  const solves = new Map<string, Solve>();
  return {
    allSessions: async () => [...sessions.values()],
    allSolves: async () => [...solves.values()],
    solvesForSession: async (id) => [...solves.values()].filter((s) => s.sessionId === id),
    getSolve: async (id) => solves.get(id),
    putSession: async (s) => void sessions.set(s.id, s),
    putSolve: async (s) => void solves.set(s.id, s),
    bulkPut: async (a, b) => {
      a.forEach((s) => sessions.set(s.id, s));
      b.forEach((s) => solves.set(s.id, s));
    },
    clear: async () => {
      sessions.clear();
      solves.clear();
    },
  };
}

let active: Storage = idbStorage;
let checked: Promise<void> | null = null;
export let persistent = true;

/** Resolves once we know whether IndexedDB works. */
function ready() {
  checked ??= Promise.resolve().then(db).then(
    () => undefined,
    () => {
      active = memoryStorage();
      persistent = false;
    },
  );
  return checked;
}

export const storage: Storage = new Proxy({} as Storage, {
  get: (_t, key: keyof Storage) =>
    async (...args: unknown[]) => {
      await ready();
      return (active[key] as (...a: unknown[]) => unknown)(...args);
    },
});
