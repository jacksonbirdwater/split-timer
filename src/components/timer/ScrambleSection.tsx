import { Box, Copy, RefreshCw } from "lucide-react";
import { useData } from "../../store/data";
import { toggleVisualization, useSettings } from "../../store/settings";
import { toast } from "../../store/toast";
import { IconButton } from "../ui/Button";

export async function copyScramble() {
  const s = useData.getState().scramble;
  if (!s) return;
  try {
    await navigator.clipboard.writeText(s);
    toast("Scramble copied");
  } catch {
    toast("Couldn't access the clipboard", { tone: "error" });
  }
}

export function ScrambleSection() {
  const scramble = useData((s) => s.scramble);
  const error = useData((s) => s.scrambleError);
  const newScramble = useData((s) => s.newScramble);
  const vis = useSettings((s) => s.visualization);
  const keys = useSettings((s) => s.shortcuts);
  const hint = (label: string, k: string) => (k ? `${label} (${k})` : label);
  const len = scramble?.length ?? 0;
  const size = len > 260 ? "text-[13px] leading-6" : len > 120 ? "text-[15px] leading-7" : "text-[17px] leading-8 sm:text-lg";

  return (
    <section aria-label="Scramble" className="flex flex-col items-center px-4">
      <div className="flex min-h-16 w-full max-w-3xl items-center justify-center">
        {error ? (
          <p className="text-[13px] text-error">
            {error}{" "}
            <button className="underline underline-offset-2" onClick={() => void newScramble()}>Try again</button>
          </p>
        ) : scramble ? (
          <p
            key={scramble}
            className={`animate-fade-in select-text whitespace-pre-line text-center font-mono tracking-tight text-fg ${size}`}
            aria-live="polite"
          >
            {scramble}
          </p>
        ) : (
          <p className="text-[13px] text-muted" aria-live="polite">Generating scramble…</p>
        )}
      </div>
      <div className="mt-2 flex items-center gap-1">
        <IconButton size="sm" label={hint("New scramble", keys.newScramble)} onClick={() => void newScramble()}>
          <RefreshCw size={14} />
        </IconButton>
        <IconButton size="sm" label={hint("Copy scramble", keys.copyScramble)} disabled={!scramble} onClick={() => void copyScramble()}>
          <Copy size={14} />
        </IconButton>
        <IconButton
          size="sm"
          label={hint(vis === "off" ? "Show scramble preview" : "Hide scramble preview", keys.toggleVisualization)}
          active={vis !== "off"}
          onClick={toggleVisualization}
        >
          <Box size={14} />
        </IconButton>
      </div>
    </section>
  );
}
