import { lazy, Suspense, useEffect } from "react";
import { AccountDialog } from "./components/AccountDialog";
import { Nav } from "./components/Nav";
import { Toaster } from "./components/ui/Toaster";
import { useRoute } from "./hooks/useRoute";
import { useApplyTheme } from "./hooks/useTheme";
import { TimerPage } from "./pages/TimerPage";
import { useData } from "./store/data";
import { initSync } from "./sync/sync";

const StatsPage = lazy(() => import("./pages/StatsPage"));
const SessionsPage = lazy(() => import("./pages/SessionsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

export function App() {
  useApplyTheme();
  const route = useRoute();
  const ready = useData((s) => s.ready);

  useEffect(() => {
    void useData.getState().init();
    void initSync();
  }, []);

  useEffect(() => {
    const titles = { timer: "split. — speedcubing timer", stats: "Stats · split.", sessions: "Sessions · split.", settings: "Settings · split." };
    document.title = titles[route];
  }, [route]);

  return (
    <div className="flex h-full flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-elevated focus:px-3 focus:py-1.5">
        Skip to content
      </a>
      <Nav route={route} />
      <main id="main" className="min-h-0 flex-1">
        {!ready ? null : route === "timer" ? (
          <TimerPage />
        ) : (
          <Suspense fallback={null}>
            <div className="h-full overflow-y-auto">
              {route === "stats" && <StatsPage />}
              {route === "sessions" && <SessionsPage />}
              {route === "settings" && <SettingsPage />}
            </div>
          </Suspense>
        )}
      </main>
      <AccountDialog />
      <Toaster />
    </div>
  );
}
