import { Box } from "lucide-react";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <Box size={18} strokeWidth={2} className="text-accent" />
      <span className="text-[15px] font-semibold tracking-tight text-fg">
        split<span className="text-accent">.</span>
      </span>
    </span>
  );
}
