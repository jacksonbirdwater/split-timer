import { ChevronDown } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { forwardRef } from "react";
import { formatShortcut } from "../../lib/keys";

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ${
        checked ? "border-accent bg-accent" : "border-line-strong bg-elevated"
      }`}
    >
      <span
        className={`inline-block size-3.5 rounded-full transition-transform duration-150 ${
          checked ? "translate-x-[18px] bg-accent-fg" : "translate-x-[2px] bg-fg-2"
        }`}
      />
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-7 rounded-[5px] px-3 text-[13px] font-medium transition-colors duration-150 ${
            o.value === value ? "bg-elevated text-fg shadow-sm" : "text-muted hover:text-fg"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Select({ className = "", children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative inline-flex ${className}`}>
      <select
        {...rest}
        className="h-8 w-full appearance-none rounded-md border border-line bg-surface pl-3 pr-8 text-[13px] text-fg transition-colors duration-150 hover:border-line-strong"
      >
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className = "", ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      {...rest}
      className={`h-9 w-full rounded-md border border-line bg-bg px-3 text-sm text-fg placeholder:text-muted transition-colors duration-150 hover:border-line-strong focus:border-accent focus:outline-none ${className}`}
    />
  );
});

export function Kbd({ combo }: { combo: string }) {
  return (
    <span className="inline-flex gap-1">
      {formatShortcut(combo).map((k) => (
        <kbd key={k} className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-elevated px-1.5 font-mono text-2xs text-fg-2">
          {k}
        </kbd>
      ))}
    </span>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[13px] font-medium text-fg-2">
      {children}
    </label>
  );
}
