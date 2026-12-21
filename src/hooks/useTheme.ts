import { useEffect, useState } from "react";
import { useSettings } from "../store/settings";

/** Applies theme/accent to <html> and follows the OS when theme is "system". */
export function useApplyTheme() {
  const theme = useSettings((s) => s.theme);
  const accent = useSettings((s) => s.accent);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const t = theme === "system" ? (mq.matches ? "light" : "dark") : theme;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#ffffff" : "#0d0d0f");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);
}

/** Resolved CSS colours for SVG charts (CSS variables can't be used in SVG attributes reliably). */
export function useChartColors() {
  const theme = useSettings((s) => s.theme);
  const accent = useSettings((s) => s.accent);
  const [c, setC] = useState(() => readColors());
  useEffect(() => {
    const id = requestAnimationFrame(() => setC(readColors()));
    return () => cancelAnimationFrame(id);
  }, [theme, accent]);
  return c;
}

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    accent: v("--accent"),
    text: v("--text"),
    text2: v("--text-2"),
    muted: v("--muted"),
    border: v("--border"),
    surface: v("--surface"),
    elevated: v("--elevated"),
    bg: v("--bg"),
    success: v("--success"),
    series: [v("--series-1"), v("--series-2"), v("--series-3")],
  };
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}
