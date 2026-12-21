import { useSyncExternalStore } from "react";

export type Route = "timer" | "stats" | "sessions" | "settings";
const ROUTES: Route[] = ["timer", "stats", "sessions", "settings"];

function read(): Route {
  const h = window.location.hash.replace(/^#\/?/, "") as Route;
  return ROUTES.includes(h) ? h : "timer";
}

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, read, () => "timer");
}

export function navigate(r: Route) {
  window.location.hash = r === "timer" ? "/" : `/${r}`;
}
