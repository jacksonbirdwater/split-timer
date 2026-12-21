import { create } from "zustand";

export interface Toast {
  id: number;
  message: string;
  tone?: "default" | "error" | "success";
  action?: { label: string; run: () => void };
}

interface ToastStore {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">, ms?: number) => void;
  dismiss: (id: number) => void;
}

let n = 0;
export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  push: (t, ms = 4000) => {
    const id = ++n;
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    setTimeout(() => get().dismiss(id), ms);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = (message: string, opts: Omit<Toast, "id" | "message"> = {}, ms?: number) =>
  useToasts.getState().push({ message, ...opts }, ms);
