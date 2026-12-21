import { useState } from "react";
import { parseTimeInput } from "../../lib/time";
import { useData } from "../../store/data";
import { useSettings } from "../../store/settings";

/** "Typing" input method: enter times from an external timer. */
export function TypingInput() {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const add = useData((s) => s.addSolve);
  const font = useSettings((s) => s.timerFont);
  return (
    <form
      className="flex w-full flex-col items-center"
      onSubmit={(e) => {
        e.preventDefault();
        const p = parseTimeInput(value);
        if (!p) {
          setError(true);
          return;
        }
        void add(p);
        setValue("");
      }}
    >
      <input
        aria-label="Enter time"
        inputMode="decimal"
        autoComplete="off"
        autoFocus
        value={value}
        placeholder="0.00"
        onChange={(e) => {
          setValue(e.target.value);
          setError(false);
        }}
        className={`tabular w-full max-w-[min(90vw,720px)] bg-transparent text-center font-medium leading-none text-fg placeholder:text-line-strong focus:outline-none timer-font-${font} text-[clamp(64px,14vw,150px)] ${error ? "text-error" : ""}`}
      />
      <p className={`mt-6 text-[12px] tracking-wide ${error ? "text-error" : "text-muted"}`}>
        {error ? "Use 12.34, 1:02.34, 1234, 12.34+ or DNF" : "Type a time and press Enter"}
      </p>
    </form>
  );
}
