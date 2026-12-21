import { Copy } from "lucide-react";
import { averageOf, trimmedIndices } from "../../lib/stats";
import { effectiveTime, formatSolve, formatTime } from "../../lib/time";
import { useCurrentSession, useData } from "../../store/data";
import { useSettings } from "../../store/settings";
import { toast } from "../../store/toast";
import { puzzleName } from "../../lib/puzzles";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

/** Breakdown of the current aoN: trimmed results in parentheses, as in WCA results. */
export function AverageDialog({ n, onClose }: { n: number | null; onClose: () => void }) {
  const solves = useData((s) => s.solves);
  const session = useCurrentSession();
  const precision = useSettings((s) => s.precision);
  if (n == null) return null;
  const win = solves.slice(-n);
  const times = win.map(effectiveTime);
  const avg = averageOf(times);
  const trimmed = trimmedIndices(times);
  const text = [
    `Ao${n}: ${formatTime(avg, precision, { round: true })}${session ? ` (${puzzleName(session.puzzle)})` : ""}`,
    "",
    ...win.map((s, i) => {
      const t = formatSolve(s, precision);
      return `${i + 1}. ${trimmed.has(i) ? `(${t})` : t}   ${s.scramble.replace(/\n/g, " ")}`;
    }),
  ].join("\n");

  return (
    <Dialog
      open
      onClose={onClose}
      width="max-w-2xl"
      title={`Current Ao${n}: ${formatTime(avg, precision, { round: true })}`}
      description="Results in parentheses are trimmed from the average."
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
          <Button
            size="sm"
            icon={<Copy size={14} />}
            onClick={() => navigator.clipboard.writeText(text).then(() => toast("Average copied"), () => toast("Couldn't access the clipboard", { tone: "error" }))}
          >
            Copy
          </Button>
        </>
      }
    >
      <ol className="max-h-[50vh] overflow-y-auto rounded-md border border-line">
        {win.map((s, i) => (
          <li key={s.id} className="flex gap-4 border-b border-line px-3 py-2 last:border-0">
            <span className="tabular w-6 shrink-0 text-right text-[12px] leading-6 text-muted">{i + 1}</span>
            <span className={`tabular w-20 shrink-0 text-[13px] font-medium leading-6 ${trimmed.has(i) ? "text-muted" : "text-fg"}`}>
              {trimmed.has(i) ? `(${formatSolve(s, precision)})` : formatSolve(s, precision)}
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-[12px] leading-6 text-fg-2" title={s.scramble}>
              {s.scramble.replace(/\n/g, " ")}
            </span>
          </li>
        ))}
      </ol>
    </Dialog>
  );
}
