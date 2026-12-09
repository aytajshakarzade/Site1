"use client";
import { motion } from "motion/react";
import { useLocale } from "next-intl";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { formatMoney, formatNumber } from "@/lib/utils";

export function Kpi({ label, value, money, hint, i = 0 }: { label: string; value: number; money?: boolean; hint?: string; i?: number }) {
  const locale = useLocale();
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.4 }} className="rounded-xl2 border border-line bg-white p-5">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-2 text-[28px] font-bold tracking-tight"><AnimatedNumber value={value} format={(n) => (money ? formatMoney(n, locale) : formatNumber(n, locale))} /></p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </motion.div>
  );
}
