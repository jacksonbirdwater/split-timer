import { ls } from "../lib/safeStorage";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { create } from "zustand";
import { storage } from "../db/db";
import type { Session, Solve } from "../lib/types";
import { onLocalChange, useData } from "../store/data";

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const syncAvailable = !!(URL_ && KEY);

type Status = "unavailable" | "signed-out" | "idle" | "syncing" | "error";

interface SyncState {
  status: Status;
  email: string | null;
  lastSyncedAt: number | null;
  error: string | null;
}

export const useSync = create<SyncState>(() => ({
  status: syncAvailable ? "signed-out" : "unavailable",
  email: null,
  lastSyncedAt: null,
  error: null,
}));

let client: SupabaseClient | null = null;
let user: User | null = null;
let running: Promise<void> | null = null;
let again = false;
let debounce: number | undefined;

async function getClient() {
  if (!syncAvailable) throw new Error("Cloud sync is not configured");
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(URL_!, KEY!, { auth: { persistSession: true, detectSessionInUrl: true } });
  }
  return client;
}

const cursorKey = (kind: "push" | "pull", table: string) => `split.sync.${user?.id}.${kind}.${table}`;

export function resetSyncCursors() {
  if (!user) return;
  for (const t of ["sessions", "solves"]) {
    ls.remove(cursorKey("push", t));
    ls.remove(cursorKey("pull", t));
  }
}

function setUser(u: User | null) {
  user = u;
  useSync.setState({ email: u?.email ?? null, status: u ? "idle" : "signed-out", error: null });
  if (u) void syncNow();
}

export async function initSync() {
  if (!syncAvailable) return;
  const c = await getClient();
  const { data } = await c.auth.getSession();
  setUser(data.session?.user ?? null);
  c.auth.onAuthStateChange((_e, session) => {
    const next = session?.user ?? null;
    if (next?.id !== user?.id) setUser(next);
  });
  onLocalChange(() => {
    window.clearTimeout(debounce);
    debounce = window.setTimeout(() => void syncNow(), 2000);
  });
  window.addEventListener("focus", () => void syncNow());
  window.setInterval(() => void syncNow(), 60000);
}

export async function signInWithEmail(email: string) {
  const c = await getClient();
  const { error } = await c.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
}

export async function signOut() {
  const c = await getClient();
  await c.auth.signOut();
}

async function pushTable<T extends { id: string; updatedAt: number }>(c: SupabaseClient, table: string, rows: T[]) {
  const cursor = Number(ls.get(cursorKey("push", table)) ?? 0);
  const dirty = rows.filter((r) => r.updatedAt > cursor);
  for (let i = 0; i < dirty.length; i += 500) {
    const chunk = dirty.slice(i, i + 500);
    const { error } = await c.from(table).upsert(
      chunk.map((r) => ({ id: r.id, user_id: user!.id, data: r, updated_at: r.updatedAt })),
      { onConflict: "id" },
    );
    if (error) throw error;
    const max = Math.max(...chunk.map((r) => r.updatedAt));
    ls.set(cursorKey("push", table), String(Math.max(cursor, max)));
  }
}

async function pullTable<T extends { id: string; updatedAt: number }>(
  c: SupabaseClient,
  table: string,
  local: Map<string, T>,
): Promise<T[]> {
  let cursor = ls.get(cursorKey("pull", table)) ?? "1970-01-01T00:00:00Z";
  const incoming: T[] = [];
  for (;;) {
    const { data, error } = await c
      .from(table)
      .select("data, synced_at")
      .gt("synced_at", cursor)
      .order("synced_at", { ascending: true })
      .limit(1000);
    if (error) throw error;
    if (!data?.length) break;
    for (const row of data as { data: T; synced_at: string }[]) {
      const mine = local.get(row.data.id);
      if (!mine || mine.updatedAt < row.data.updatedAt) incoming.push(row.data);
    }
    cursor = (data[data.length - 1] as { synced_at: string }).synced_at;
    if (data.length < 1000) break;
  }
  ls.set(cursorKey("pull", table), cursor);
  return incoming;
}

/** Pull remote changes, merge last-write-wins, then push local changes. */
export function syncNow(): Promise<void> {
  if (!syncAvailable || !user) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    useSync.setState({ status: "syncing", error: null });
    try {
      const c = await getClient();
      const [sessions, solves] = await Promise.all([storage.allSessions(), storage.allSolves()]);
      const inSessions = await pullTable<Session>(c, "sessions", new Map(sessions.map((s) => [s.id, s])));
      const inSolves = await pullTable<Solve>(c, "solves", new Map(solves.map((s) => [s.id, s])));
      if (inSessions.length || inSolves.length) {
        await storage.bulkPut(inSessions, inSolves);
        await useData.getState().reload();
      }
      const [s2, v2] = await Promise.all([storage.allSessions(), storage.allSolves()]);
      await pushTable(c, "sessions", s2);
      await pushTable(c, "solves", v2);
      useSync.setState({ status: "idle", lastSyncedAt: Date.now() });
    } catch (e) {
      useSync.setState({ status: "error", error: e instanceof Error ? e.message : "Sync failed" });
    }
  })().finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return running;
}
