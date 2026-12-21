import { Download, RotateCcw, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../components/ui/Button";
import { Kbd, Segmented, Select, Switch } from "../components/ui/Controls";
import { ConfirmDialog } from "../components/ui/Dialog";
import { download, parseImport, solvesToCsv } from "../lib/io";
import { eventToShortcut } from "../lib/keys";
import { PUZZLE_MAP } from "../lib/puzzles";
import { useData } from "../store/data";
import { ACCENTS, ACTION_LABELS, DEFAULT_SHORTCUTS, useSettings, type ActionId } from "../store/settings";
import { toast } from "../store/toast";
import { useUi } from "../store/ui";
import { resetSyncCursors, syncAvailable, useSync } from "../sync/sync";

export default function SettingsPage() {
  const s = useSettings();
  const sync = useSync();
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.location.hash.includes("data")) document.getElementById("data")?.scrollIntoView();
  }, []);

  const exportAll = async (kind: "json" | "csv") => {
    const b = await useData.getState().exportBundle();
    const date = new Date().toISOString().slice(0, 10);
    if (kind === "json") download(`split-backup-${date}.json`, JSON.stringify(b, null, 2));
    else download(`split-solves-${date}.csv`, solvesToCsv(b.solves, b.sessions), "text/csv");
  };

  const onImport = async (f: File) => {
    try {
      const parsed = parseImport(await f.text());
      const r = await useData.getState().importBundle(parsed);
      toast(`Imported ${r.solves} solve${r.solves === 1 ? "" : "s"} in ${r.sessions} session${r.sessions === 1 ? "" : "s"} from ${parsed.source}`, { tone: "success" }, 5000);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Import failed", { tone: "error" }, 6000);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-20 sm:px-6">
      <div className="py-8">
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-[13px] text-muted">Saved automatically on this device.</p>
      </div>

      <Group title="Timer">
        <Row label="Input method" description="Use the built-in timer, or type times from a Stackmat or another timer.">
          <Segmented label="Input method" value={s.inputMethod} onChange={(v) => s.set({ inputMethod: v })} options={[{ value: "timer", label: "Timer" }, { value: "typing", label: "Typing" }]} />
        </Row>
        <Row label="Precision" description="Decimal places shown for times and averages.">
          <Segmented label="Precision" value={s.precision} onChange={(v) => s.set({ precision: v })} options={[{ value: 2, label: "0.01" }, { value: 3, label: "0.001" }]} />
        </Row>
        <Row label="Hold to start" description="How long to hold space or the screen before the timer is ready.">
          <Select aria-label="Hold duration" value={s.holdDuration} onChange={(e) => s.set({ holdDuration: Number(e.target.value) })}>
            {[0, 100, 200, 300, 400, 550, 750, 1000].map((v) => <option key={v} value={v}>{v === 0 ? "Instant" : `${v / 1000}s`}</option>)}
          </Select>
        </Row>
        <Row label="While solving" description="What the timer shows while running. Hiding it can help you focus.">
          <Select aria-label="Running display" value={s.runningDisplay} onChange={(e) => s.set({ runningDisplay: e.target.value as typeof s.runningDisplay })}>
            <option value="precise">Full time</option>
            <option value="seconds">Seconds only</option>
            <option value="hidden">Hidden</option>
          </Select>
        </Row>
        <Row label="Focus mode" description="Fade everything except the timer while a solve is running.">
          <Switch label="Focus mode" checked={s.focusMode} onChange={(v) => s.set({ focusMode: v })} />
        </Row>
      </Group>

      <Group title="Inspection">
        <Row label="Inspection" description="Count down before each solve, as in WCA competition.">
          <Switch label="Inspection" checked={s.inspection} onChange={(v) => s.set({ inspection: v })} />
        </Row>
        <Row label="Duration" description="Inspection time in seconds." disabled={!s.inspection}>
          <Select aria-label="Inspection duration" disabled={!s.inspection} value={s.inspectionDuration} onChange={(e) => s.set({ inspectionDuration: Number(e.target.value) })}>
            {[8, 10, 12, 15, 20, 30].map((v) => <option key={v} value={v}>{v}s</option>)}
          </Select>
        </Row>
        <Row label="Warnings" description="Colour change (and a tone, if sounds are on) with 7s and 3s left." disabled={!s.inspection}>
          <Switch label="Inspection warnings" checked={s.inspectionWarnings} onChange={(v) => s.set({ inspectionWarnings: v })} />
        </Row>
        <Row label="Automatic penalties" description="+2 when inspection runs over, DNF after 2 more seconds." disabled={!s.inspection}>
          <Switch label="Automatic inspection penalties" checked={s.inspectionPenalties} onChange={(v) => s.set({ inspectionPenalties: v })} />
        </Row>
      </Group>

      <Group title="Scrambles">
        <Row label="Scramble preview" description="Show the scrambled puzzle. The 3D view can be dragged to rotate.">
          <Segmented label="Scramble preview" value={s.visualization} onChange={(v) => s.set(v === "off" ? { visualization: v } : { visualization: v, lastVisualization: v })} options={[{ value: "2D", label: "2D" }, { value: "3D", label: "3D" }, { value: "off", label: "Off" }]} />
        </Row>
        {(["555", "666", "777"] as const).map((p) => {
          const def = PUZZLE_MAP[p].randomMoveLength!;
          return (
            <Row key={p} label={`${PUZZLE_MAP[p].name} length`} description={`Moves per random-move scramble. WCA uses ${def}.`}>
              <Select
                aria-label={`${PUZZLE_MAP[p].name} scramble length`}
                value={s.scrambleLength[p] ?? def}
                onChange={(e) => s.set({ scrambleLength: { ...s.scrambleLength, [p]: Number(e.target.value) } })}
              >
                {[def - 20, def - 10, def, def + 10, def + 20].map((v) => <option key={v} value={v}>{v}{v === def ? " (WCA)" : ""}</option>)}
              </Select>
            </Row>
          );
        })}
        <Note>Other puzzles use random-state scrambles from cubing.js, so their length is fixed by the official generator.</Note>
      </Group>

      <Group title="Appearance">
        <Row label="Theme">
          <Segmented label="Theme" value={s.theme} onChange={(v) => s.set({ theme: v })} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }]} />
        </Row>
        <Row label="Accent colour">
          <div role="radiogroup" aria-label="Accent colour" className="flex gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={s.accent === a.id}
                aria-label={a.label}
                title={a.label}
                onClick={() => s.set({ accent: a.id })}
                className={`size-6 rounded-full ring-offset-2 ring-offset-bg transition-shadow duration-150 ${s.accent === a.id ? "ring-2 ring-fg-2" : "hover:ring-2 hover:ring-line-strong"}`}
                style={{ background: a.color }}
              />
            ))}
          </div>
        </Row>
        <Row label="Timer font">
          <Segmented label="Timer font" value={s.timerFont} onChange={(v) => s.set({ timerFont: v })} options={[{ value: "geist-mono", label: "Mono" }, { value: "geist", label: "Sans" }, { value: "system-mono", label: "System" }]} />
        </Row>
        <Row label="Timer size">
          <Segmented label="Timer size" value={s.timerSize} onChange={(v) => s.set({ timerSize: v })} options={[{ value: "s", label: "S" }, { value: "m", label: "M" }, { value: "l", label: "L" }]} />
        </Row>
        <Row label="Solve history panel" description="Show the history beside the timer on wide screens.">
          <Switch label="Solve history panel" checked={s.showHistory} onChange={(v) => s.set({ showHistory: v })} />
        </Row>
        <Row label="Session chart" description="Show recent performance under the timer on wide screens.">
          <Switch label="Session chart" checked={s.showChart} onChange={(v) => s.set({ showChart: v })} />
        </Row>
      </Group>

      <Group title="Sound">
        <Row label="Sound effects" description="Subtle tones when the timer starts and stops, and for inspection warnings.">
          <Switch label="Sound effects" checked={s.sounds} onChange={(v) => s.set({ sounds: v })} />
        </Row>
      </Group>

      <Group title="Keyboard shortcuts" action={<Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => s.set({ shortcuts: DEFAULT_SHORTCUTS })}>Restore defaults</Button>}>
        <Row label="Start / stop timer"><Kbd combo="Space" /></Row>
        <Row label="Cancel inspection"><Kbd combo="Esc" /></Row>
        {(Object.keys(ACTION_LABELS) as ActionId[]).map((a) => (
          <Row key={a} label={ACTION_LABELS[a]}>
            <ShortcutRecorder action={a} />
          </Row>
        ))}
        <Note>Shortcuts work on the timer page and are ignored while typing in a field.</Note>
      </Group>

      <Group title="Data" id="data">
        <Row label="Export" description="Download every session and solve. JSON can be imported again; CSV opens in spreadsheets.">
          <div className="flex gap-2">
            <Button size="sm" icon={<Download size={13} />} onClick={() => void exportAll("json")}>JSON</Button>
            <Button size="sm" icon={<Download size={13} />} onClick={() => void exportAll("csv")}>CSV</Button>
          </div>
        </Row>
        <Row label="Import" description="Add solves from a split. backup or a csTimer export. Existing data is kept.">
          <Button size="sm" icon={<Upload size={13} />} onClick={() => file.current?.click()}>Choose file</Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onImport(f);
              e.target.value = "";
            }}
          />
        </Row>
        <Row label="Account and sync" description={syncAvailable ? (sync.email ? `Signed in as ${sync.email}.` : "Optional. Sign in to sync across devices.") : "This deployment stores data locally only."}>
          <Button size="sm" onClick={() => useUi.getState().set({ accountOpen: true })}>{sync.email ? "Manage" : syncAvailable ? "Sign in" : "Details"}</Button>
        </Row>
        <Row label="Clear data on this device" description={sync.email ? "Removes local solves. Synced data stays in your account and downloads again." : "Permanently removes every session and solve stored in this browser."}>
          <Button size="sm" variant="danger" onClick={() => setConfirmClear(true)}>Clear data</Button>
        </Row>
        <Row label="Reset settings" description="Return every setting on this page to its default.">
          <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)}>Reset</Button>
        </Row>
      </Group>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all data on this device?"
        description="Every session and solve in this browser will be removed. This can't be undone, so export a backup first if you might need it."
        confirmLabel="Clear data"
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          resetSyncCursors();
          void useData.getState().clearAll().then(() => toast("Local data cleared"));
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Reset all settings?"
        description="Theme, timer behaviour and shortcuts return to their defaults. Your solves are not affected."
        confirmLabel="Reset settings"
        onClose={() => setConfirmReset(false)}
        onConfirm={() => { s.reset(); toast("Settings reset"); }}
      />
    </div>
  );
}

function Group({ title, children, action, id }: { title: string; children: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-4 border-t border-line pb-6 pt-8">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div>{children}</div>
    </section>
  );
}

function Row({ label, description, children, disabled }: { label: string; description?: string; children: ReactNode; disabled?: boolean }) {
  return (
    <div className={`flex min-h-14 items-center justify-between gap-6 py-3 transition-opacity duration-150 ${disabled ? "opacity-45" : ""}`}>
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-fg">{label}</div>
        {description && <div className="mt-0.5 text-[12px] leading-5 text-muted">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="pt-2 text-[12px] leading-5 text-muted">{children}</p>;
}

function ShortcutRecorder({ action }: { action: ActionId }) {
  const shortcuts = useSettings((s) => s.shortcuts);
  const set = useSettings((s) => s.set);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") return setRecording(false);
      const combo = eventToShortcut(e);
      if (!combo) return;
      if (combo === "Space") {
        setError("Reserved");
        return;
      }
      const next = { ...shortcuts };
      const clash = (Object.keys(next) as ActionId[]).find((k) => k !== action && next[k] === combo);
      if (clash) next[clash] = "";
      next[action] = combo;
      set({ shortcuts: next });
      if (clash) toast(`Removed ${combo} from “${ACTION_LABELS[clash]}”`);
      setRecording(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [recording, shortcuts, action, set]);

  return (
    <button
      type="button"
      onClick={() => { setRecording(!recording); setError(null); }}
      onBlur={() => setRecording(false)}
      aria-label={`Change shortcut for ${ACTION_LABELS[action]}`}
      className={`inline-flex h-8 min-w-24 items-center justify-center rounded-md border px-2 text-[12px] transition-colors duration-150 ${
        recording ? "border-accent text-fg" : "border-transparent hover:border-line"
      }`}
    >
      {recording ? (error ?? "Press keys…") : shortcuts[action] ? <Kbd combo={shortcuts[action]} /> : <span className="text-muted">Not set</span>}
    </button>
  );
}
