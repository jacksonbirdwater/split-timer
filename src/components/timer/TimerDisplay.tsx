import { useEffect, useRef } from "react";
import type { Phase } from "../../hooks/useTimer";
import { beep } from "../../lib/sound";
import { formatSolve, formatTime } from "../../lib/time";
import type { Solve } from "../../lib/types";
import { useSettings } from "../../store/settings";

const SIZES = {
  s: "text-[clamp(64px,13vw,120px)]",
  m: "text-[clamp(76px,17vw,176px)]",
  l: "text-[clamp(88px,21vw,232px)]",
};

interface Props {
  phase: Phase;
  startRef: React.RefObject<number>;
  inspectStartRef: React.RefObject<number | null>;
  last: Solve | undefined;
}

/**
 * The big number. While running or inspecting, text is written straight to the
 * DOM from requestAnimationFrame so React never re-renders at 60fps. The
 * displayed value is cosmetic; recorded times come from event timestamps.
 */
export function TimerDisplay({ phase, startRef, inspectStartRef, last }: Props) {
  const el = useRef<HTMLSpanElement>(null);
  const s = useSettings();
  const inspecting = inspectStartRef.current != null && phase !== "running" && phase !== "idle";
  const showInspection = phase === "inspection" || (inspecting && (phase === "holding" || phase === "ready"));

  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    const tick = () => {
      const ms = performance.now() - startRef.current;
      if (el.current) {
        el.current.textContent =
          s.runningDisplay === "hidden" ? "solving" : s.runningDisplay === "seconds" ? String(Math.floor(ms / 1000)) : formatTime(ms, s.precision);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [phase, s.runningDisplay, s.precision, startRef]);

  useEffect(() => {
    if (!showInspection) return;
    let raf = 0;
    let warned = 0;
    const D = s.inspectionDuration;
    const tick = () => {
      const start = inspectStartRef.current;
      if (start == null) return;
      const elapsed = (performance.now() - start) / 1000;
      const remaining = D - elapsed;
      const level = elapsed >= D ? 3 : elapsed >= D - 3 ? 2 : elapsed >= D - 7 ? 1 : 0;
      if (s.inspectionWarnings && level > warned && level <= 2) {
        if (s.sounds) beep(level === 2 ? 1046 : 784, 0.1);
        warned = level;
      }
      if (el.current) {
        el.current.textContent = phase === "ready" ? formatTime(0, s.precision) : elapsed > D + 2 ? "DNF" : elapsed > D ? "+2" : String(Math.ceil(remaining));
        el.current.dataset.warn = String(s.inspectionWarnings ? level : elapsed >= D ? 3 : 0);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [showInspection, phase, s.inspectionDuration, s.inspectionWarnings, s.sounds, s.precision, inspectStartRef]);

  let text: string;
  if (phase === "ready") text = formatTime(0, s.precision);
  else if (last) text = formatSolve(last, s.precision);
  else text = formatTime(0, s.precision);

  const live = showInspection || phase === "running";
  const color = phase === "ready" ? "text-success" : phase === "holding" ? "text-error" : "text-fg";

  return (
    <div
      role="timer"
      aria-live="off"
      className={`tabular select-none whitespace-nowrap font-medium leading-none transition-colors duration-100 timer-font-${s.timerFont} ${SIZES[s.timerSize]} ${color}`}
    >
      {/* Driven imperatively from rAF; React never renders children into it. */}
      <span
        ref={el}
        hidden={!live}
        className={phase === "holding" || phase === "ready" ? "" : "data-[warn=1]:text-warn data-[warn=2]:text-error data-[warn=3]:text-error"}
      />
      {!live && <span>{text}</span>}
    </div>
  );
}
