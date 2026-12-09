"use client";
import { Minus, Plus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function Counter({ value, onChange, min = 0, max = 16, decLabel, incLabel, id }: { value: number; onChange: (n: number) => void; min?: number; max?: number; decLabel: string; incLabel: string; id?: string }) {
  const btn = "grid h-8 w-8 place-items-center rounded-full border border-[#B0B0B0] text-ink-muted transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-[#B0B0B0]";
  return (
    <div className="flex items-center gap-3" id={id}>
      <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={decLabel}><Minus className="h-3.5 w-3.5" /></button>
      <span className="relative w-6 overflow-hidden text-center tabular-nums" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={value} className="block" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.18 }}>{value}</motion.span>
        </AnimatePresence>
      </span>
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={incLabel}><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
}
