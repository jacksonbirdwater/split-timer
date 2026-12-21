import { useToasts } from "../../store/toast";

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-pop-in pointer-events-auto flex min-h-10 items-center gap-4 rounded-lg border border-line bg-elevated py-2 pl-4 pr-2 text-[13px] text-fg shadow-lg shadow-black/30"
        >
          <span className={t.tone === "error" ? "text-error" : ""}>{t.message}</span>
          {t.action ? (
            <button
              type="button"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
              className="h-7 rounded-md px-2 font-medium text-accent hover:bg-surface"
            >
              {t.action.label}
            </button>
          ) : (
            <span className="w-2" />
          )}
        </div>
      ))}
    </div>
  );
}
