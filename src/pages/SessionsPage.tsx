import { Check, Download, Pencil, Plus, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, IconButton } from "../components/ui/Button";
import { Input, Label, Select } from "../components/ui/Controls";
import { ConfirmDialog, Dialog } from "../components/ui/Dialog";
import { Menu } from "../components/ui/Menu";
import { useAllData } from "../hooks/useAllData";
import { navigate } from "../hooks/useRoute";
import { download, slug } from "../lib/io";
import { PUZZLES, puzzleName, type PuzzleId } from "../lib/puzzles";
import { relativeTime, summarize } from "../lib/summary";
import { formatTime } from "../lib/time";
import type { Session } from "../lib/types";
import { useData } from "../store/data";
import { useSettings } from "../store/settings";
import { toast } from "../store/toast";

export default function SessionsPage() {
  const { loaded, sessions, solves } = useAllData();
  const currentId = useData((s) => s.currentSessionId);
  const precision = useSettings((s) => s.precision);
  const [filter, setFilter] = useState<PuzzleId | "all">("all");
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Session | null>(null);

  const rows = useMemo(() => {
    const by = new Map<string, typeof solves>();
    for (const s of solves) {
      const l = by.get(s.sessionId);
      if (l) l.push(s);
      else by.set(s.sessionId, [s]);
    }
    return sessions
      .filter((s) => filter === "all" || s.puzzle === filter)
      .map((s) => ({ s, sum: summarize(by.get(s.id) ?? []) }))
      .sort((a, b) => Math.max(b.s.updatedAt, b.sum.last ?? 0) - Math.max(a.s.updatedAt, a.sum.last ?? 0));
  }, [sessions, solves, filter]);

  const exportSession = async (s: Session) => {
    const b = await useData.getState().exportBundle(s.id);
    download(`split-${slug(s.name)}.json`, JSON.stringify(b, null, 2));
  };

  if (!loaded) return null;
  const deletingCount = deleting ? solves.filter((x) => x.sessionId === deleting.id).length : 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 py-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Sessions</h1>
          <p className="mt-1 text-[13px] text-muted">Organise practice by goal, method or puzzle.</p>
        </div>
        <div className="flex items-center gap-2">
          <Menu
            ariaLabel="Filter by puzzle"
            align="right"
            label={<span className="text-fg">{filter === "all" ? "All puzzles" : puzzleName(filter)}</span>}
            buttonClassName="bg-surface border border-line"
            items={[
              { key: "all", label: "All puzzles", selected: filter === "all", onSelect: () => setFilter("all") },
              ...PUZZLES.map((p) => ({ key: p.id, label: p.name, selected: filter === p.id, onSelect: () => setFilter(p.id) })),
            ]}
          />
          <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => setCreating(true)}>New session</Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line px-6 py-16 text-center">
          <p className="text-[15px] font-medium">No {filter === "all" ? "" : `${puzzleName(filter)} `}sessions</p>
          <p className="mt-2 text-[13px] text-muted">Create one to start tracking this puzzle separately.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead>
              <tr className="text-left text-2xs uppercase tracking-wider text-muted">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Puzzle</th>
                <th className="pb-3 text-right font-medium">Solves</th>
                <th className="pb-3 text-right font-medium">Best</th>
                <th className="pb-3 text-right font-medium">Mean</th>
                <th className="pb-3 text-right font-medium">Last activity</th>
                <th className="pb-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="tabular">
              {rows.map(({ s, sum }) => (
                <tr key={s.id} className="group border-t border-line">
                  <td className="py-2 pr-4">
                    {renaming === s.id ? (
                      <RenameField session={s} onDone={() => setRenaming(null)} />
                    ) : (
                      <button
                        type="button"
                        title="Open in timer"
                        onClick={async () => { await useData.getState().switchSession(s.id); navigate("timer"); }}
                        className="flex h-8 items-center gap-2 text-left font-medium text-fg hover:text-accent"
                      >
                        {s.name}
                        {s.id === currentId && <span className="rounded border border-line px-1.5 py-px text-2xs font-medium text-fg-2">Current</span>}
                      </button>
                    )}
                  </td>
                  <td className="py-2 text-fg-2">{puzzleName(s.puzzle)}</td>
                  <td className="py-2 text-right text-fg-2">{sum.count}</td>
                  <td className="py-2 text-right text-fg-2">{formatTime(sum.best, precision)}</td>
                  <td className="py-2 text-right text-fg-2">{formatTime(sum.mean, precision, { round: true })}</td>
                  <td className="py-2 text-right text-muted">{relativeTime(Math.max(sum.last ?? 0, s.createdAt))}</td>
                  <td className="py-2 pl-4">
                    <div className="flex justify-end gap-0.5 opacity-100 transition-opacity duration-150 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                      <IconButton size="sm" label={`Rename ${s.name}`} onClick={() => setRenaming(s.id)}><Pencil size={13} /></IconButton>
                      <IconButton size="sm" label={`Export ${s.name}`} onClick={() => void exportSession(s)}><Download size={13} /></IconButton>
                      <IconButton size="sm" label={`Delete ${s.name}`} className="hover:!text-error" onClick={() => setDeleting(s)}><Trash2 size={13} /></IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NewSessionDialog open={creating} onClose={() => setCreating(false)} defaultPuzzle={filter === "all" ? "333" : filter} />
      <ConfirmDialog
        open={!!deleting}
        title={`Delete “${deleting?.name}”?`}
        description={deletingCount ? `This removes the session and its ${deletingCount} solve${deletingCount === 1 ? "" : "s"}. Export it first if you may want them later.` : "This session has no solves."}
        confirmLabel="Delete session"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          void useData.getState().deleteSession(deleting.id).then(() => toast(`Deleted “${deleting.name}”`));
        }}
      />
    </div>
  );
}

function RenameField({ session, onDone }: { session: Session; onDone: () => void }) {
  const [name, setName] = useState(session.name);
  const save = () => {
    if (name.trim() && name.trim() !== session.name) void useData.getState().renameSession(session.id, name);
    onDone();
  };
  return (
    <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Input autoFocus aria-label="Session name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Escape" && onDone()} className="h-8 max-w-56" />
      <IconButton size="sm" type="submit" label="Save name"><Check size={14} /></IconButton>
      <IconButton size="sm" label="Cancel" onClick={onDone}><X size={14} /></IconButton>
    </form>
  );
}

function NewSessionDialog({ open, onClose, defaultPuzzle }: { open: boolean; onClose: () => void; defaultPuzzle: PuzzleId }) {
  const [name, setName] = useState("");
  const [puzzle, setPuzzle] = useState<PuzzleId>(defaultPuzzle);
  const [prevOpen, setPrevOpen] = useState(false);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) { setName(""); setPuzzle(defaultPuzzle); }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New session"
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button size="sm" variant="primary" type="submit" form="new-session">Create and open</Button>
        </>
      }
    >
      <form
        id="new-session"
        className="grid gap-4 sm:grid-cols-[1fr_160px]"
        onSubmit={async (e) => {
          e.preventDefault();
          await useData.getState().createSession(puzzle, name);
          onClose();
          navigate("timer");
        }}
      >
        <div>
          <Label htmlFor="sn">Name</Label>
          <Input id="sn" autoFocus maxLength={60} placeholder="e.g. OH practice" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="sp">Puzzle</Label>
          <Select id="sp" className="w-full [&>select]:h-9" value={puzzle} onChange={(e) => setPuzzle(e.target.value as PuzzleId)}>
            {PUZZLES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </div>
      </form>
    </Dialog>
  );
}
