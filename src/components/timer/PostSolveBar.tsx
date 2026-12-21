import { MessageSquare, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Penalty, Solve } from "../../lib/types";
import { useData } from "../../store/data";

const OPTIONS: { value: Penalty; label: string }[] = [
  { value: "none", label: "OK" },
  { value: "plus2", label: "+2" },
  { value: "dnf", label: "DNF" },
];

/** Quick actions for the solve just recorded: penalty, note, delete. */
export function PostSolveBar({ solve }: { solve: Solve }) {
  const update = useData((s) => s.updateSolve);
  const del = useData((s) => s.deleteSolve);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState(solve.note);

  if (noting) {
    return (
      <form
        className="animate-fade-in flex w-full max-w-sm items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void update(solve.id, { note: note.trim() });
          setNoting(false);
        }}
      >
        <input
          autoFocus
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setNoting(false)}
          onBlur={() => {
            void update(solve.id, { note: note.trim() });
            setNoting(false);
          }}
          placeholder="Add a note and press Enter"
          className="h-8 flex-1 rounded-md border border-line bg-surface px-3 text-[13px] text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </form>
    );
  }

  return (
    <div className="animate-fade-in flex items-center gap-1" role="group" aria-label="Last solve actions">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={solve.penalty === o.value}
          onClick={() => void update(solve.id, { penalty: o.value })}
          className={`h-7 rounded-md px-2.5 text-[12px] font-medium tracking-wide transition-colors duration-150 ${
            solve.penalty === o.value ? "bg-elevated text-fg" : "text-muted hover:bg-elevated hover:text-fg"
          }`}
        >
          {o.label}
        </button>
      ))}
      <span className="mx-1 h-4 w-px bg-line" />
      <button
        type="button"
        title={solve.note || "Add note"}
        aria-label="Add note"
        onClick={() => setNoting(true)}
        className={`inline-flex size-7 items-center justify-center rounded-md transition-colors duration-150 hover:bg-elevated hover:text-fg ${solve.note ? "text-accent" : "text-muted"}`}
      >
        <MessageSquare size={14} />
      </button>
      <button
        type="button"
        aria-label="Delete solve"
        title="Delete solve"
        onClick={() => void del(solve.id)}
        className="inline-flex size-7 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-elevated hover:text-error"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
