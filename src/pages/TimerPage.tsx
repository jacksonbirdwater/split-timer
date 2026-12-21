import { History, Layers, Plus } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useRef } from "react";
import { HistoryPanel } from "../components/timer/HistoryPanel";
import { ManualEntryDialog } from "../components/timer/ManualEntryDialog";
import { PostSolveBar } from "../components/timer/PostSolveBar";
import { copyScramble, ScrambleSection } from "../components/timer/ScrambleSection";
import { ScramblePreview } from "../components/timer/ScramblePreview";
import { StatsStrip } from "../components/timer/StatsStrip";
import { TimerDisplay } from "../components/timer/TimerDisplay";
import { TypingInput } from "../components/timer/TypingInput";
import { IconButton } from "../components/ui/Button";
import { Menu } from "../components/ui/Menu";
import { navigate } from "../hooks/useRoute";
import { useMediaQuery } from "../hooks/useTheme";
import { eventTime, useTimer, type Phase } from "../hooks/useTimer";
import { anyDialogOpen, eventToShortcut, isEditableTarget } from "../lib/keys";
import { PUZZLES, puzzleName } from "../lib/puzzles";
import type { Penalty } from "../lib/types";
import { useCurrentSession, useData } from "../store/data";
import { getSettings, toggleVisualization, useSettings, type ActionId } from "../store/settings";
import { useUi } from "../store/ui";

const SessionChart = lazy(() => import("../components/timer/SessionChart").then((m) => ({ default: m.SessionChart })));


export function TimerPage() {
  const session = useCurrentSession();
  const sessions = useData((s) => s.sessions);
  const solves = useData((s) => s.solves);
  const lastSolveId = useData((s) => s.lastSolveId);
  const scramble = useData((s) => s.scramble);
  const settings = useSettings();
  const ui = useUi();
  const wide = useMediaQuery("(min-width: 1024px)");
  const coarse = useMediaQuery("(pointer: coarse)");

  const onSolve = useCallback((time: number, penalty: Penalty) => {
    void useData.getState().addSolve({ time, penalty });
  }, []);
  const timer = useTimer(onSolve);
  const { phase } = timer;
  const typing = settings.inputMethod === "typing";

  // Focus mode: fade everything but the timer while a solve is running.
  useEffect(() => {
    ui.set({ timing: phase === "running" && settings.focusMode });
  }, [phase, settings.focusMode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => useUi.getState().set({ timing: false }), []);

  const runAction = useCallback((a: ActionId) => {
    const d = useData.getState();
    const s = getSettings();
    const last = d.solves[d.solves.length - 1];
    switch (a) {
      case "newScramble": return void d.newScramble();
      case "copyScramble": return void copyScramble();
      case "undoSolve": return void d.undoLastSolve();
      case "penaltyNone": return last && void d.updateSolve(last.id, { penalty: "none" });
      case "penaltyPlus2": return last && void d.updateSolve(last.id, { penalty: "plus2" });
      case "penaltyDnf": return last && void d.updateSolve(last.id, { penalty: "dnf" });
      case "addTime": return useUi.getState().set({ manualOpen: true });
      case "toggleHistory":
        if (window.matchMedia("(min-width: 1024px)").matches) s.set({ showHistory: !s.showHistory });
        else useUi.getState().set({ historyDrawer: !useUi.getState().historyDrawer });
        return;
      case "toggleVisualization":
        return toggleVisualization();
    }
  }, []);

  // Keyboard: space drives the timer; any key stops it; shortcuts when idle.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const phase = timer.phaseRef.current;
      if (phase === "running") {
        e.preventDefault();
        timer.press(eventTime(e), e.code === "Space");
        return;
      }
      if (isEditableTarget(e.target) || anyDialogOpen()) return;
      const s = getSettings();
      if (e.code === "Space" && !typing && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        if (e.repeat) return;
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
        timer.press(eventTime(e));
        return;
      }
      if (e.key === "Escape") {
        if (phase !== "idle") timer.cancel();
        return;
      }
      if (phase !== "idle" || e.repeat) return;
      const combo = eventToShortcut(e);
      const action = (Object.keys(s.shortcuts) as ActionId[]).find((k) => s.shortcuts[k] === combo);
      if (action) {
        e.preventDefault();
        runAction(action);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      if (timer.phaseRef.current === "idle" && (isEditableTarget(e.target) || anyDialogOpen())) return;
      if (timer.release(eventTime(e))) e.preventDefault();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [timer, typing, runAction]);

  // Touch: press on the timer area, release anywhere.
  const touching = useRef(false);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      if (!touching.current) return;
      touching.current = false;
      timer.release(eventTime(e));
    };
    const cancel = () => {
      if (!touching.current) return;
      touching.current = false;
      timer.cancel();
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [timer]);

  const onZoneDown = (e: React.PointerEvent) => {
    if (typing || e.pointerType === "mouse" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select, [role=listbox]")) return;
    if (anyDialogOpen()) return;
    e.preventDefault();
    touching.current = true;
    timer.press(eventTime(e));
  };

  const fade = ui.timing ? "pointer-events-none opacity-0" : "opacity-100";
  const last = solves[solves.length - 1];
  const showPost = phase === "idle" && !!last && last.id === lastSolveId;
  const showBottom = (settings.showChart && wide) || settings.visualization !== "off";
  const puzzle = session?.puzzle ?? "333";

  const sessionItems = [
    ...sessions
      .filter((s) => s.puzzle === puzzle)
      .map((s) => ({ key: s.id, label: s.name, selected: s.id === session?.id, onSelect: () => void useData.getState().switchSession(s.id) })),
    { key: "__new", label: "New session", icon: <Plus size={14} />, separatorBefore: true, onSelect: () => void useData.getState().createSession(puzzle) },
    { key: "__manage", label: "Manage sessions", icon: <Layers size={14} />, onSelect: () => navigate("sessions") },
  ];

  return (
    <div className="flex h-full">
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Puzzle + session */}
        <div className={`flex h-16 shrink-0 items-center justify-between px-4 transition-opacity duration-200 sm:px-6 ${fade}`}>
          <Menu
            ariaLabel="Puzzle"
            label={<span className="text-fg">{puzzleName(puzzle)}</span>}
            buttonClassName="bg-surface border border-line"
            items={PUZZLES.map((p) => ({ key: p.id, label: p.name, selected: p.id === puzzle, onSelect: () => void useData.getState().setPuzzle(p.id) }))}
          />
          <div className="flex items-center gap-1">
            <Menu ariaLabel="Session" align="right" label={<span className="max-w-[40vw] truncate text-fg">{session?.name}</span>} items={sessionItems} />
            <IconButton
              label={`${wide && settings.showHistory ? "Hide" : "Show"} history${settings.shortcuts.toggleHistory ? ` (${settings.shortcuts.toggleHistory})` : ""}`}
              active={wide ? settings.showHistory : ui.historyDrawer}
              onClick={() => runAction("toggleHistory")}
            >
              <History size={16} />
            </IconButton>
          </div>
        </div>

        <div className={`transition-opacity duration-200 ${fade}`}>
          <ScrambleSection />
        </div>

        {/* Timer zone (touch target on mobile) */}
        <div
          onPointerDown={onZoneDown}
          className={`flex min-h-[200px] flex-1 select-none flex-col items-center justify-center px-4 ${typing ? "" : "touch-none"}`}
        >
          {typing ? (
            <TypingInput />
          ) : (
            <>
              <TimerDisplay phase={phase} startRef={timer.startRef} inspectStartRef={timer.inspectStartRef} last={last && last.id === lastSolveId ? last : undefined} />
              <div className={`mt-8 flex h-8 items-center transition-opacity duration-200 ${phase === "running" ? "opacity-0" : ""}`}>
                {showPost ? <PostSolveBar key={last.id} solve={last} /> : <Hint phase={phase} coarse={coarse} inspection={settings.inspection} />}
              </div>
            </>
          )}
        </div>

        <div className={`shrink-0 px-4 pb-6 transition-opacity duration-200 sm:px-6 ${fade}`}>
          <StatsStrip />
        </div>

        {showBottom && (
          <div className={`flex h-44 shrink-0 gap-6 border-t border-line px-4 py-5 transition-opacity duration-200 sm:px-6 [@media(max-height:760px)]:hidden ${fade}`}>
            {settings.showChart && wide && (
              <div className="min-w-0 flex-1">
                <Suspense fallback={null}>
                  <SessionChart />
                </Suspense>
              </div>
            )}
            {settings.visualization !== "off" && (
              <div className={`h-full ${settings.showChart && wide ? "w-56" : "mx-auto w-64"}`}>
                <ScramblePreview puzzle={puzzle} scramble={scramble} mode={settings.visualization} />
              </div>
            )}
          </div>
        )}
      </div>

      {wide && settings.showHistory && (
        <aside aria-label="Solve history" className={`w-80 shrink-0 border-l border-line transition-opacity duration-200 ${fade}`}>
          <HistoryPanel />
        </aside>
      )}

      {!wide && ui.historyDrawer && (
        <div className="fixed inset-0 z-40" data-menu-open="" onKeyDown={(e) => e.key === "Escape" && ui.set({ historyDrawer: false })}>
          <div className="animate-fade-in absolute inset-0 bg-[var(--overlay)]" onClick={() => ui.set({ historyDrawer: false })} />
          <aside aria-label="Solve history" className="animate-pop-in absolute inset-y-0 right-0 w-[min(360px,92vw)] border-l border-line bg-bg">
            <HistoryPanel onClose={() => ui.set({ historyDrawer: false })} />
          </aside>
        </div>
      )}

      {/* While running, the whole screen is a stop button. */}
      {phase === "running" && (
        <div
          className="fixed inset-0 z-30 cursor-none"
          onPointerDown={(e) => {
            e.preventDefault();
            touching.current = true;
            timer.press(eventTime(e));
          }}
        />
      )}

      <ManualEntryDialog />
    </div>
  );
}

function Hint({ phase, coarse, inspection }: { phase: Phase; coarse: boolean; inspection: boolean }) {
  const act = coarse ? "touch and hold" : "hold space";
  const text =
    phase === "ready" ? "Release to start"
    : phase === "holding" ? "Keep holding"
    : phase === "inspection" ? `Inspecting · ${act} to start`
    : inspection ? (coarse ? "Tap to inspect" : "Press space to inspect")
    : coarse ? "Touch and hold to start" : "Hold space to start";
  return <p className="text-[12px] font-medium uppercase tracking-[0.25em] text-muted">{text}</p>;
}
