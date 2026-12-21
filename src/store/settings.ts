import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ActionId =
  | "newScramble" | "copyScramble" | "undoSolve" | "penaltyNone" | "penaltyPlus2"
  | "penaltyDnf" | "toggleHistory" | "addTime" | "toggleVisualization";

export const ACTION_LABELS: Record<ActionId, string> = {
  newScramble: "New scramble",
  copyScramble: "Copy scramble",
  undoSolve: "Undo last solve",
  penaltyNone: "Last solve: no penalty",
  penaltyPlus2: "Last solve: +2",
  penaltyDnf: "Last solve: DNF",
  toggleHistory: "Toggle solve history",
  addTime: "Add time manually",
  toggleVisualization: "Toggle scramble preview",
};

export const DEFAULT_SHORTCUTS: Record<ActionId, string> = {
  newScramble: "N",
  copyScramble: "C",
  undoSolve: "Alt+Z",
  penaltyNone: "Alt+1",
  penaltyPlus2: "Alt+2",
  penaltyDnf: "Alt+3",
  toggleHistory: "H",
  addTime: "T",
  toggleVisualization: "V",
};

export type Accent = "violet" | "blue" | "teal" | "amber" | "rose" | "mono";
export const ACCENTS: { id: Accent; label: string; color: string }[] = [
  { id: "violet", label: "Violet", color: "#8B5CF6" },
  { id: "blue", label: "Blue", color: "#3B82F6" },
  { id: "teal", label: "Teal", color: "#14B8A6" },
  { id: "amber", label: "Amber", color: "#F59E0B" },
  { id: "rose", label: "Rose", color: "#F43F5E" },
  { id: "mono", label: "Mono", color: "#A1A1AA" },
];

export interface Settings {
  precision: 2 | 3;
  holdDuration: number;
  inputMethod: "timer" | "typing";
  runningDisplay: "precise" | "seconds" | "hidden";
  inspection: boolean;
  inspectionDuration: number;
  inspectionWarnings: boolean;
  inspectionPenalties: boolean;
  timerFont: "geist-mono" | "geist" | "system-mono";
  timerSize: "s" | "m" | "l";
  theme: "dark" | "light" | "system";
  accent: Accent;
  scrambleLength: Partial<Record<"555" | "666" | "777", number>>;
  visualization: "2D" | "3D" | "off";
  lastVisualization: "2D" | "3D";
  sounds: boolean;
  showHistory: boolean;
  showChart: boolean;
  focusMode: boolean;
  shortcuts: Record<ActionId, string>;
}

export const DEFAULT_SETTINGS: Settings = {
  precision: 2,
  holdDuration: 300,
  inputMethod: "timer",
  runningDisplay: "precise",
  inspection: false,
  inspectionDuration: 15,
  inspectionWarnings: true,
  inspectionPenalties: true,
  timerFont: "geist-mono",
  timerSize: "m",
  theme: "dark",
  accent: "violet",
  scrambleLength: {},
  visualization: "2D",
  lastVisualization: "2D",
  sounds: false,
  showHistory: true,
  showChart: true,
  focusMode: true,
  shortcuts: DEFAULT_SHORTCUTS,
};

interface SettingsStore extends Settings {
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: "split.settings",
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Settings>;
        return { ...current, ...p, shortcuts: { ...DEFAULT_SHORTCUTS, ...(p.shortcuts ?? {}) } };
      },
    },
  ),
);

export const getSettings = () => useSettings.getState();

/** Toggle the scramble preview, remembering whether it was 2D or 3D. */
export function toggleVisualization() {
  const s = getSettings();
  if (s.visualization === "off") s.set({ visualization: s.lastVisualization });
  else s.set({ visualization: "off", lastVisualization: s.visualization });
}
