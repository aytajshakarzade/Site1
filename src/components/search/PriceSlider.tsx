"use client";
import { useLocale } from "next-intl";
import { formatMoney } from "@/lib/utils";

export function PriceSlider({ min, max, value, onChange, labels }: { min: number; max: number; value: [number, number]; onChange: (v: [number, number]) => void; labels: { min: string; max: string } }) {
  const locale = useLocale();
  const [lo, hi] = value;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  return (
    <div>
      <div className="relative h-8">
        <div className="absolute top-1/2 h-0.5 w-full -translate-y-1/2 rounded bg-line" />
        <div className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded bg-ink transition-all duration-150" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input aria-label={labels.min} type="range" min={min} max={max} step={5} value={lo} onChange={(e) => onChange([Math.min(Number(e.target.value), hi - 5), hi])} className="pointer-events-none absolute inset-0 w-full" />
        <input aria-label={labels.max} type="range" min={min} max={max} step={5} value={hi} onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + 5)])} className="pointer-events-none absolute inset-0 w-full" />
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex-1 rounded-xl border border-[#B0B0B0] px-3 py-2"><p className="text-xs text-ink-muted">{labels.min}</p><p className="tabular-nums">{formatMoney(lo, locale)}</p></div>
        <span className="text-ink-muted">–</span>
        <div className="flex-1 rounded-xl border border-[#B0B0B0] px-3 py-2"><p className="text-xs text-ink-muted">{labels.max}</p><p className="tabular-nums">{formatMoney(hi, locale)}{hi >= max ? "+" : ""}</p></div>
      </div>
    </div>
  );
}
