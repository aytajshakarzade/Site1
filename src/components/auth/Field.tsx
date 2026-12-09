"use client";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useId, useState } from "react";
import { cn } from "@/lib/utils";

type Props = React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; showLabel?: string; hideLabel?: string; textarea?: boolean };

export const Field = forwardRef<HTMLInputElement, Props>(function Field({ label, error, type = "text", showLabel, hideLabel, className, ...rest }, ref) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPw = type === "password";
  return (
    <div className={className}>
      <div className={cn("relative rounded-lg border bg-white transition focus-within:border-2 focus-within:border-ink", error ? "border-[#C13515] bg-[#FFF8F6]" : "border-[#B0B0B0]")}>
        <input
          ref={ref}
          id={id}
          type={isPw && visible ? "text" : type}
          placeholder=" "
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className="peer h-14 w-full rounded-lg bg-transparent px-3 pb-1.5 pt-6 text-[15px] outline-none"
          {...rest}
        />
        <label htmlFor={id} className="pointer-events-none absolute left-3 top-4 origin-left text-[15px] text-ink-muted transition-all duration-150 peer-focus:top-2 peer-focus:text-xs peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-xs">
          {label}
        </label>
        {isPw && (
          <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? hideLabel : showLabel} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink hover:bg-canvas-soft">
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      <AnimatePresence>
        {error && (
          <motion.p id={`${id}-err`} role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-1.5 flex items-center gap-1.5 text-xs text-[#C13515]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }>(function TextArea({ label, hint, error, ...rest }, ref) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <textarea ref={ref} id={id} rows={4} aria-invalid={!!error} className={cn("w-full rounded-lg border px-3 py-3 text-[15px] outline-none focus:border-2 focus:border-ink", error ? "border-[#C13515]" : "border-[#B0B0B0]")} {...rest} />
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-[#C13515]">{error}</p>}
    </div>
  );
});
