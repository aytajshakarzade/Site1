"use client";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "dark" | "secondary" | "ghost" | "danger";
const V: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover active:scale-[0.98]",
  dark: "bg-ink text-white hover:bg-black active:scale-[0.98]",
  secondary: "border border-ink bg-white text-ink hover:bg-canvas-soft",
  ghost: "text-ink underline-offset-4 hover:underline",
  danger: "bg-[#C13515] text-white hover:bg-[#A12B10]",
};
export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; size?: "sm" | "md" | "lg" };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", loading, size = "md", className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex select-none items-center justify-center gap-2 rounded-lg font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" && "h-9 px-3 text-sm",
        size === "md" && "h-11 px-5 text-[15px]",
        size === "lg" && "h-12 px-6 text-base",
        V[variant],
        className,
      )}
      {...rest}
    >
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
      {loading && <Loader2 className="absolute h-5 w-5 animate-spin" aria-hidden />}
    </button>
  );
});
