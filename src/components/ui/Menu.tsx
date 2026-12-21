import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export interface MenuItem {
  key: string;
  label: ReactNode;
  hint?: ReactNode;
  selected?: boolean;
  icon?: ReactNode;
  onSelect: () => void;
  separatorBefore?: boolean;
  heading?: string;
}

interface MenuProps {
  label: ReactNode;
  ariaLabel: string;
  items: MenuItem[];
  align?: "left" | "right";
  className?: string;
  buttonClassName?: string;
}

/** Accessible dropdown menu: arrow keys, Home/End, Enter, Esc, outside click. */
export function Menu({ label, ariaLabel, items, align = "left", className = "", buttonClassName = "" }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    const sel = items.findIndex((i) => i.selected);
    setActive(sel >= 0 ? sel : 0);
    requestAnimationFrame(() => list.current?.focus());
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (i: number) => {
    setOpen(false);
    btn.current?.focus();
    items[i]?.onSelect();
  };

  return (
    <div ref={root} className={`relative ${className}`} data-menu-open={open ? "" : undefined}>
      <button
        ref={btn}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`inline-flex h-8 items-center gap-2 rounded-md px-3 text-[13px] font-medium text-fg-2 transition-colors duration-150 hover:bg-elevated hover:text-fg ${
          open ? "bg-elevated text-fg" : ""
        } ${buttonClassName}`}
      >
        {label}
        <ChevronDown size={14} className={`text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          ref={list}
          id={id}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setActive((a) => Math.min(items.length - 1, a + 1));
            else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
            else if (e.key === "Home") setActive(0);
            else if (e.key === "End") setActive(items.length - 1);
            else if (e.key === "Enter" || e.key === " ") choose(active);
            else if (e.key === "Escape" || e.key === "Tab") {
              setOpen(false);
              btn.current?.focus();
            } else return;
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`animate-pop-in absolute top-full z-40 mt-1 max-h-[min(420px,70vh)] min-w-[200px] overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-xl shadow-black/30 outline-none ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {items.map((it, i) => (
            <div key={it.key}>
              {it.separatorBefore && <div className="mx-1 my-1 h-px bg-line" />}
              {it.heading && <div className="px-2 pb-1 pt-2 text-2xs font-medium uppercase tracking-wider text-muted">{it.heading}</div>}
              <div
                id={`${id}-${i}`}
                data-idx={i}
                role="option"
                aria-selected={!!it.selected}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={`flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-[13px] ${
                  i === active ? "bg-elevated text-fg" : "text-fg-2"
                }`}
              >
                {it.icon && <span className="text-muted">{it.icon}</span>}
                <span className="flex-1 truncate">{it.label}</span>
                {it.hint && <span className="text-2xs tabular text-muted">{it.hint}</span>}
                <Check size={14} className={it.selected ? "text-accent" : "invisible"} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
