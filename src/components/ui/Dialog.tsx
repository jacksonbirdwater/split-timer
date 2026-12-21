import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button, IconButton } from "./Button";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: string;
}

/** Native <dialog>: focus trapping, Esc to close and top-layer rendering for free. */
export function Dialog({ open, onClose, title, description, children, footer, width = "max-w-md" }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal() focuses the first focusable element (the close button). Prefer an
      // explicit [data-autofocus], then the first field, then the footer's first action.
      const target = d.querySelector<HTMLElement>(
        "[data-autofocus], input:not([type=hidden]):not([disabled]), textarea, select",
      ) ?? d.querySelector<HTMLElement>("[data-dialog-footer] button");
      target?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Browsers may close a dialog natively (e.g. repeated Esc); keep React state in sync.
      onClose={() => {
        if (open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-32px)] ${width} rounded-lg border border-line bg-surface p-0 text-fg shadow-2xl shadow-black/40`}
    >
      <div className="flex items-start justify-between gap-4 px-6 pt-5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-1 text-[13px] leading-5 text-fg-2">{description}</p>}
        </div>
        <IconButton label="Close" size="sm" onClick={onClose} className="-mr-2 -mt-1">
          <X size={16} />
        </IconButton>
      </div>
      {children && <div className="px-6 pt-4">{children}</div>}
      <div data-dialog-footer className="flex justify-end gap-2 px-6 pb-5 pt-6">{footer}</div>
    </dialog>
  );
}

interface ConfirmProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose} data-autofocus>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
