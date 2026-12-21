import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "../lib/sound";
import type { Penalty } from "../lib/types";
import { getSettings } from "../store/settings";

export type Phase = "idle" | "inspection" | "holding" | "ready" | "running";

/**
 * Timer state machine. All timing uses event timestamps (same clock as
 * performance.now()), so recorded times are independent of rendering.
 *
 * idle --press--> holding --(hold elapsed)--> ready --release--> running --press--> idle
 * With inspection: idle --release--> inspection --press--> holding ...
 */
export function useTimer(onSolve: (time: number, penalty: Penalty) => void) {
  const [phase, setPhaseState] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const startRef = useRef(0);
  const inspectStartRef = useRef<number | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);
  const ignoreRelease = useRef(false);
  const pendingInspection = useRef(false);
  const onSolveRef = useRef(onSolve);
  onSolveRef.current = onSolve;

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const idleOrInspection = () => (inspectStartRef.current != null ? "inspection" : "idle");

  /**
   * @param consumeRelease whether the matching release event will arrive later
   *   (space / pointer). Other keys that stop the timer have no matching release.
   */
  const press = useCallback((ts: number, consumeRelease = true): boolean => {
    const p = phaseRef.current;
    if (p === "running") {
      const elapsed = ts - startRef.current;
      ignoreRelease.current = consumeRelease;
      setPhase("idle");
      const s = getSettings();
      if (s.sounds) beep(660, 0.06);
      const insp = inspectionPenaltyRef.current;
      inspectionPenaltyRef.current = "none";
      onSolveRef.current(Math.max(0, elapsed), insp);
      return true;
    }
    if (p === "holding" || p === "ready") return true;
    const s = getSettings();
    if (p === "idle" && s.inspection) {
      pendingInspection.current = true;
      return true;
    }
    setPhase("holding");
    window.clearTimeout(holdTimer.current);
    const goReady = () => {
      if (phaseRef.current === "holding") setPhase("ready");
    };
    if (s.holdDuration <= 0) goReady();
    else holdTimer.current = window.setTimeout(goReady, s.holdDuration);
    return true;
  }, [setPhase]);

  const inspectionPenaltyRef = useRef<Penalty>("none");

  const release = useCallback((ts: number): boolean => {
    if (ignoreRelease.current) {
      ignoreRelease.current = false;
      return true;
    }
    if (pendingInspection.current) {
      pendingInspection.current = false;
      inspectStartRef.current = ts;
      setPhase("inspection");
      return true;
    }
    const p = phaseRef.current;
    if (p === "holding") {
      window.clearTimeout(holdTimer.current);
      setPhase(idleOrInspection());
      return true;
    }
    if (p === "ready") {
      const s = getSettings();
      inspectionPenaltyRef.current = "none";
      if (inspectStartRef.current != null) {
        const used = (ts - inspectStartRef.current) / 1000;
        if (s.inspectionPenalties) {
          if (used > s.inspectionDuration + 2) inspectionPenaltyRef.current = "dnf";
          else if (used > s.inspectionDuration) inspectionPenaltyRef.current = "plus2";
        }
        inspectStartRef.current = null;
      }
      startRef.current = ts;
      setPhase("running");
      if (s.sounds) beep(523, 0.05);
      return true;
    }
    return false;
  }, [setPhase]);

  /** Abort inspection or a hold in progress. */
  const cancel = useCallback(() => {
    window.clearTimeout(holdTimer.current);
    pendingInspection.current = false;
    inspectStartRef.current = null;
    if (phaseRef.current !== "running") setPhase("idle");
  }, [setPhase]);

  useEffect(() => () => window.clearTimeout(holdTimer.current), []);

  return { phase, phaseRef, startRef, inspectStartRef, press, release, cancel };
}

/** Event timestamps share performance.now()'s clock in modern browsers; guard old epoch-based ones. */
export function eventTime(e: { timeStamp: number }): number {
  const now = performance.now();
  return e.timeStamp > 0 && Math.abs(e.timeStamp - now) < 60000 ? e.timeStamp : now;
}
