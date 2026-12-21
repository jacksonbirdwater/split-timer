import { create } from "zustand";

/** Transient UI state shared across components. */
interface UiState {
  timing: boolean;
  accountOpen: boolean;
  manualOpen: boolean;
  historyDrawer: boolean;
  set: (p: Partial<Omit<UiState, "set">>) => void;
}

export const useUi = create<UiState>((set) => ({
  timing: false,
  accountOpen: false,
  manualOpen: false,
  historyDrawer: false,
  set: (p) => set(p),
}));
