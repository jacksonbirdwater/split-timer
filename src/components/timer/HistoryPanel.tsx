import { ChevronDown, Copy, MessageSquare, Plus, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { rollingAverage } from "../../lib/stats";
import { effectiveTime, formatSolve, formatTime, parseTimeInput } from "../../lib/time";
import type { Penalty, Solve } from "../../lib/types";
import { useData } from "../../store/data";
import { useSettings } from "../../store/settings";
import { toast } from "../../store/toast";
import { useUi } from "../../store/ui";
import { IconButton } from "../ui/Button";

const PAGE = 100;

export function HistoryPanel({ onClose }: { onClose?: () => void }) {
  const solves = useData((s) => s.solves);
  const precision = useSettings((s) => s.precision);
  const setUi = useUi((s) => s.set);
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    const times = solves.map(effectiveTime);
    const a5 = rollingAverage(times, 5);
    const a12 = rollingAverage(times, 12);
    return solves.map((s, i) => ({ s, i, a5: a5[i], a12: a12[i] })).reverse();
  }, [solves]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between pl-4 pr-2">
        <h2 className="text-[13px] font-medium text-fg">
          History <span className="tabular ml-1 text-muted">{solves.length}</span>
        </h2>
        <div className="flex items-center">
          <IconButton size="sm" label="Add time manually" onClick={() => setUi({ manualOpen: true })}>
            <Plus size={15} />
          </IconButton>
          {onClose && (
            <IconButton size="sm" label="Close history" onClick={onClose}>
              <X size={15} />
            </IconButton>
          )}
        </div>
      </div>
      <div className="grid h-7 shrink-0 grid-cols-[40px_1fr_1fr_1fr_20px] items-center gap-2 border-y border-line px-4 text-2xs font-medium uppercase tracking-wider text-muted">
        <span>#</span>
        <span>Time</span>
        <span>Ao5</span>
        <span>Ao12</span>
        <span />
      </div>
      {solves.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <p className="text-[13px] text-fg-2">No solves yet</p>
          <p className="mt-1 text-[12px] leading-5 text-muted">Hold space to start your first solve. Each time is saved automatically.</p>
        </div>
      ) : (
        <ol className="min-h-0 flex-1 overflow-y-auto" aria-label="Solves, newest first">
          {rows.slice(0, limit).map(({ s, i, a5, a12 }) => (
            <Row
              key={s.id}
              solve={s}
              index={i}
              a5={a5}
              a12={a12}
              precision={precision}
              open={open === s.id}
              onToggle={() => setOpen(open === s.id ? null : s.id)}
            />
          ))}
          {rows.length > limit && (
            <li className="p-3">
              <button
                type="button"
                onClick={() => setLimit(limit + PAGE)}
                className="h-8 w-full rounded-md text-[12px] text-fg-2 hover:bg-elevated hover:text-fg"
              >
                Show {Math.min(PAGE, rows.length - limit)} more
              </button>
            </li>
          )}
        </ol>
      )}
    </div>
  );
}

function Row({
  solve, index, a5, a12, precision, open, onToggle,
}: {
  solve: Solve; index: number; a5: number | null; a12: number | null; precision: 2 | 3; open: boolean; onToggle: () => void;
}) {
  return (
    <li className={`border-b border-line/60 ${open ? "bg-surface" : ""}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="tabular grid h-9 w-full grid-cols-[40px_1fr_1fr_1fr_20px] items-center gap-2 px-4 text-left text-[13px] transition-colors duration-100 hover:bg-surface"
      >
        <span className="text-[12px] text-muted">{index + 1}</span>
        <span className={`flex items-center gap-1.5 font-medium ${solve.penalty === "dnf" ? "text-error" : "text-fg"}`}>
          {formatSolve(solve, precision)}
          {solve.note && <MessageSquare size={11} className="text-muted" aria-label="Has note" />}
        </span>
        <span className="text-fg-2">{formatTime(a5, precision, { round: true })}</span>
        <span className="text-fg-2">{formatTime(a12, precision, { round: true })}</span>
        <ChevronDown size={14} className={`text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <SolveDetail solve={solve} />}
    </li>
  );
}

function SolveDetail({ solve }: { solve: Solve }) {
  const update = useData((s) => s.updateSolve);
  const del = useData((s) => s.deleteSolve);
  const [note, setNote] = useState(solve.note);
  const [editing, setEditing] = useState(false);
  const [timeText, setTimeText] = useState(formatTime(solve.time, 3));
  const [bad, setBad] = useState(false);

  const saveTime = () => {
    const p = parseTimeInput(timeText);
    if (!p || p.penalty === "dnf" && p.time === 0) return setBad(true);
    void update(solve.id, { time: p.time, ...(p.penalty !== "none" ? { penalty: p.penalty } : {}) });
    setEditing(false);
  };

  return (
    <div className="animate-fade-in space-y-3 px-4 pb-4 pt-1 text-[12px]">
      <div className="flex items-center gap-1">
        {(["none", "plus2", "dnf"] as Penalty[]).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={solve.penalty === p}
            onClick={() => void update(solve.id, { penalty: p })}
            className={`h-7 rounded-md px-2.5 font-medium transition-colors duration-150 ${solve.penalty === p ? "bg-elevated text-fg" : "text-muted hover:bg-elevated hover:text-fg"}`}
          >
            {p === "none" ? "OK" : p === "plus2" ? "+2" : "DNF"}
          </button>
        ))}
        <span className="flex-1" />
        <IconButton
          size="sm"
          label="Copy scramble"
          onClick={() => navigator.clipboard.writeText(solve.scramble).then(() => toast("Scramble copied"), () => toast("Couldn't access the clipboard", { tone: "error" }))}
        >
          <Copy size={13} />
        </IconButton>
        <IconButton size="sm" label="Delete solve" className="hover:!text-error" onClick={() => void del(solve.id)}>
          <Trash2 size={13} />
        </IconButton>
      </div>
      <div className="flex items-center justify-between text-muted">
        <time dateTime={new Date(solve.createdAt).toISOString()}>
          {new Date(solve.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
        </time>
        {editing ? (
          <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); saveTime(); }}>
            <input
              autoFocus
              aria-label="Raw time"
              value={timeText}
              onChange={(e) => { setTimeText(e.target.value); setBad(false); }}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              className={`tabular h-7 w-24 rounded-md border bg-bg px-2 text-right text-fg focus:outline-none ${bad ? "border-error" : "border-line focus:border-accent"}`}
            />
            <button type="submit" className="h-7 rounded-md px-2 font-medium text-accent hover:bg-elevated">Save</button>
          </form>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="h-7 rounded-md px-2 hover:bg-elevated hover:text-fg">
            Edit time
          </button>
        )}
      </div>
      {solve.scramble && (
        <p className="select-text whitespace-pre-line break-words font-mono text-[12px] leading-5 text-fg-2">{solve.scramble}</p>
      )}
      <textarea
        value={note}
        rows={2}
        maxLength={500}
        placeholder="Note"
        aria-label="Solve note"
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== solve.note && void update(solve.id, { note: note.trim() })}
        className="w-full resize-none rounded-md border border-line bg-bg px-2.5 py-2 text-[12px] leading-5 text-fg placeholder:text-muted focus:border-accent focus:outline-none"
      />
    </div>
  );
}
