# split.

A fast, focused speedcubing timer. Open it, read the scramble, hold space.

- Accurate timing from event timestamps on the monotonic clock (`performance.now()` timebase)
- Official random-state scrambles (cubing.js) for 2×2–4×4, Pyraminx, Skewb, Square-1 and Clock; WCA-style random-move for Megaminx and 5×5–7×7 (configurable length)
- Hold-to-start with red/green readiness, optional WCA inspection with 8s/12s warnings and automatic +2/DNF
- WCA-style averages (Ao5, Ao12, Ao100, trimmed 5% each side, DNF-aware), best averages, mean, σ
- Sessions per puzzle, solve history with penalties, notes, editing and undoable deletion
- Statistics: progression with rolling averages, distribution, PB history, daily/weekly activity, session and puzzle comparisons, filters for puzzle, session and date range
- Typing mode and manual entry for external timers; JSON/CSV export; import from split. or csTimer
- Dark and light themes, six accents, three timer fonts and sizes, rebindable shortcuts, sounds, focus mode
- Works fully offline in the browser (IndexedDB); optional accounts and sync with Supabase

Design rationale, research and the design system are in [`docs/DESIGN.md`](docs/DESIGN.md).

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (statistics, time parsing, import, scrambles)
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

Requires Node 20+. The output in `dist/` is static and can be served from any host. Routing uses the URL hash, so no rewrite rules are needed. Serve the files from the same origin, because the scramble workers are loaded as module workers.

## Keyboard

| Action | Default |
|---|---|
| Start / stop | Space (any key stops) |
| Cancel inspection or hold | Esc |
| New scramble | N |
| Copy scramble | C |
| Undo last solve | Alt+Z |
| Last solve OK / +2 / DNF | Alt+1 / Alt+2 / Alt+3 |
| Toggle history | H |
| Add time manually | T |
| Toggle scramble preview | V |

All except Space and Esc can be rebound in Settings. On touch screens, touch and hold the timer area to start and tap anywhere to stop.

## Architecture

```
src/
  lib/          pure logic: stats.ts (averages), time.ts (format/parse), scramble.ts,
                randomMove.ts, io.ts (import/export), summary.ts, puzzles.ts, keys.ts
  db/db.ts      IndexedDB persistence (idb), with an in-memory fallback
  store/        zustand stores: data (sessions/solves/scramble), settings (persisted), ui, toast
  sync/sync.ts  optional Supabase auth and last-write-wins sync
  hooks/        useTimer (timer state machine), routing, theme, data loading
  components/   ui/ (design-system primitives), timer/, stats/
  pages/        TimerPage, StatsPage, SessionsPage, SettingsPage
```

- **Timing.** `useTimer` is a small state machine (idle → holding → ready → running, with optional inspection). Start and stop times are the `timeStamp` of the key or pointer events, so a slow frame can't affect a recorded time. The running display is written straight to the DOM from `requestAnimationFrame`, so React doesn't re-render 60 times a second.
- **Data.** Solves store the raw time plus a penalty (`none | plus2 | dnf`), and statistics work on derived "effective" times (DNF = ∞). Deletions are soft (`deleted: true`), so they can be undone and synced.
- **Scrambles.** cubing.js is loaded lazily and runs in a web worker. The next scramble for each puzzle is generated in advance, so "next" is instant. If the worker fails, a local random-move generator takes over for every puzzle except Square-1.
- **Performance.** The initial load is about 92 kB of gzipped JavaScript. Charts, the stats/sessions/settings pages, the scramble engine, the 3D preview and Supabase are all loaded on demand.

## Optional accounts and sync (Supabase)

1. Create a Supabase project, open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql). It creates `sessions` and `solves` tables with row-level security and a last-write-wins trigger.
2. Under Authentication → Providers, enable Email (magic links). Add your site URL to the allowed redirect URLs.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then rebuild.

When these variables are absent, the account menu explains that data is stored locally and offers export/import instead. Sync pulls remote changes since the last cursor, merges by `updatedAt`, then pushes local changes. It runs on sign-in, two seconds after any change, when the window regains focus, and every minute.
