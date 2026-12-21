import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap select-none transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg hover:brightness-110",
  secondary: "bg-elevated text-fg border border-line hover:border-line-strong",
  ghost: "text-fg-2 hover:text-fg hover:bg-elevated",
  danger: "bg-error/12 text-error border border-error/25 hover:bg-error/20",
};
const sizes: Record<Size, string> = { sm: "h-8 px-3 text-[13px]", md: "h-9 px-4 text-sm" };

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", icon, className = "", children, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  size?: "sm" | "md";
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, size = "md", className = "", children, type = "button", ...rest },
  ref,
) {
  const dim = size === "sm" ? "size-7" : "size-8";
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={`${dim} inline-flex items-center justify-center rounded-md transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none ${
        active ? "text-fg bg-elevated" : "text-muted hover:text-fg hover:bg-elevated"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});
