import { useEffect, useState } from "react";
import { parseTimeInput } from "../../lib/time";
import type { Penalty } from "../../lib/types";
import { useData } from "../../store/data";
import { useUi } from "../../store/ui";
import { Button } from "../ui/Button";
import { Input, Label, Segmented } from "../ui/Controls";
import { Dialog } from "../ui/Dialog";

export function ManualEntryDialog() {
  const open = useUi((s) => s.manualOpen);
  const setUi = useUi((s) => s.set);
  const current = useData((s) => s.scramble);
  const add = useData((s) => s.addSolve);
  const [time, setTime] = useState("");
  const [penalty, setPenalty] = useState<Penalty>("none");
  const [scramble, setScramble] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (open) {
      setTime("");
      setPenalty("none");
      setScramble(current ?? "");
      setNote("");
      setErr(false);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => setUi({ manualOpen: false });
  const submit = async () => {
    const p = parseTimeInput(time);
    if (!p) return setErr(true);
    const usedCurrent = scramble.trim() === (current ?? "").trim();
    await add({ time: p.time, penalty: p.penalty !== "none" ? p.penalty : penalty, scramble: scramble.trim(), note: note.trim() });
    if (usedCurrent) void useData.getState().newScramble();
    close();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Add time"
      description="Record a solve timed elsewhere. It's added to the current session."
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
          <Button size="sm" variant="primary" type="submit" form="manual">Add solve</Button>
        </>
      }
    >
      <form id="manual" className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <div>
            <Label htmlFor="mt">Time</Label>
            <Input id="mt" autoFocus inputMode="decimal" placeholder="12.34 or 1:02.34" value={time} onChange={(e) => { setTime(e.target.value); setErr(false); }} className={`tabular ${err ? "!border-error" : ""}`} />
          </div>
          <Segmented label="Penalty" value={penalty} onChange={setPenalty} options={[{ value: "none", label: "OK" }, { value: "plus2", label: "+2" }, { value: "dnf", label: "DNF" }]} />
        </div>
        {err && <p className="-mt-2 text-[12px] text-error">Enter a time like 12.34, 1:02.34 or 1234.</p>}
        <div>
          <Label htmlFor="ms">Scramble</Label>
          <textarea id="ms" rows={3} value={scramble} onChange={(e) => setScramble(e.target.value)} className="w-full resize-none rounded-md border border-line bg-bg px-3 py-2 font-mono text-[12px] leading-5 text-fg focus:border-accent focus:outline-none" />
        </div>
        <div>
          <Label htmlFor="mn">Note</Label>
          <Input id="mn" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
        </div>
      </form>
    </Dialog>
  );
}
