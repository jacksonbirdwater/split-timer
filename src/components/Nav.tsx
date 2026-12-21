import { CloudOff, Settings, User } from "lucide-react";
import { navigate, type Route } from "../hooks/useRoute";
import { useSync } from "../sync/sync";
import { useUi } from "../store/ui";
import { Logo } from "./Logo";
import { IconButton } from "./ui/Button";

const LINKS: { route: Route; label: string }[] = [
  { route: "timer", label: "Timer" },
  { route: "stats", label: "Stats" },
  { route: "sessions", label: "Sessions" },
];

export function Nav({ route }: { route: Route }) {
  const timing = useUi((s) => s.timing);
  const sync = useSync();
  const setUi = useUi((s) => s.set);
  return (
    <header
      className={`relative z-20 flex h-14 shrink-0 items-center justify-between border-b border-line px-4 transition-opacity duration-200 sm:px-6 ${
        timing ? "pointer-events-none opacity-0" : ""
      }`}
    >
      <a href="#/" aria-label="split. home" className="rounded-md">
        <Logo />
      </a>
      <nav aria-label="Main" className="flex items-center gap-1">
        {LINKS.map((l) => (
          <a
            key={l.route}
            href={l.route === "timer" ? "#/" : `#/${l.route}`}
            aria-current={route === l.route ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(l.route);
            }}
            className={`h-8 rounded-md px-2.5 text-[13px] font-medium leading-8 transition-colors duration-150 sm:px-3 ${
              route === l.route ? "text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {l.label}
          </a>
        ))}
        <span className="mx-1 h-4 w-px bg-line sm:mx-2" />
        <IconButton label="Settings" active={route === "settings"} onClick={() => navigate("settings")}>
          <Settings size={16} />
        </IconButton>
        <IconButton label={sync.email ? `Account (${sync.email})` : "Account"} onClick={() => setUi({ accountOpen: true })} className="relative">
          {sync.status === "error" ? <CloudOff size={16} className="text-error" /> : <User size={16} />}
          {sync.email && sync.status !== "error" && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-success" />}
        </IconButton>
      </nav>
    </header>
  );
}
