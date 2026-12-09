import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** Original 3bnb mark: a pitched roof with a rounded doorway, one continuous stroke. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-8 w-8", className)} fill="none">
      <path d="M4 15.5 16 5l12 10.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 13v12.5a1.5 1.5 0 0 0 1.5 1.5H13v-5a3 3 0 0 1 6 0v5h3.5a1.5 1.5 0 0 0 1.5-1.5V13" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-brand", className)}>
      <LogoMark />
      {!compact && <span className="text-[26px] font-extrabold leading-none tracking-[-0.04em]">{BRAND.wordmark}</span>}
    </span>
  );
}
