"use client";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { SmartImage } from "@/components/ui/SmartImage";
import { ButaBackdrop } from "@/components/brand/Buta";
import { WorkMeters } from "./WorkPanel";
import { workScore } from "@/lib/work";
import type { Listing } from "@/lib/types";
import { cn, formatMoney, tr } from "@/lib/utils";

export function WorkFinder({ listings }: { listings: Listing[] }) {
  const t = useTranslations("work");
  const tr_ = useTranslations("regions");
  const locale = useLocale();
  const [minSpeed, setMinSpeed] = useState(50);
  const [desk, setDesk] = useState(true);
  const [quiet, setQuiet] = useState(3);
  const results = useMemo(
    () => listings.filter((l) => l.wifiMbps >= minSpeed && (!desk || l.hasDesk) && l.quietScore >= quiet).sort((a, b) => workScore(b) - workScore(a)),
    [listings, minSpeed, desk, quiet],
  );
  return (
    <div className="mx-auto max-w-page px-5 py-10 md:px-10 xl:px-20">
      <section className="relative overflow-hidden rounded-xl2 bg-ink p-6 text-white md:p-10">
        <ButaBackdrop tone="white" />
        <div className="relative max-w-2xl">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-white/80">{t("subtitle")}</p>
        </div>
        <div className="relative mt-8 grid gap-6 rounded-xl2 bg-white p-5 text-ink md:grid-cols-3">
          <div>
            <label htmlFor="w-speed" className="flex justify-between text-sm font-semibold"><span>{t("speed")}</span><span className="tabular-nums">{t("speedMin", { mbps: minSpeed })}</span></label>
            <input id="w-speed" type="range" min={0} max={250} step={10} value={minSpeed} onChange={(e) => setMinSpeed(+e.target.value)} className="mt-3 h-8 w-full" style={{ background: `linear-gradient(to right,#222 ${(minSpeed / 250) * 100}%,#ddd ${(minSpeed / 250) * 100}%) center/100% 2px no-repeat` }} />
          </div>
          <div>
            <p className="flex justify-between text-sm font-semibold"><span>{t("quiet")}</span><span>{t("quietMin", { n: quiet })}</span></p>
            <div className="mt-3 flex gap-1.5">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={quiet === n} onClick={() => setQuiet(n)} className={cn("h-10 flex-1 rounded-lg border text-sm font-semibold transition", n <= quiet ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{n}</button>)}</div>
          </div>
          <label className="flex items-center justify-between gap-3 self-end rounded-lg border border-line px-4 py-3 text-sm font-semibold">
            {t("deskOnly")}
            <button type="button" role="switch" aria-checked={desk} onClick={() => setDesk(!desk)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", desk ? "bg-brand" : "bg-line")}><motion.span layout className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow", desk ? "right-0.5" : "left-0.5")} /></button>
          </label>
        </div>
      </section>
      <div className="mt-8 flex items-center justify-between">
        <motion.h2 key={results.length} animate={{ opacity: [0.4, 1] }} className="text-lg font-semibold" aria-live="polite">{t("results", { count: results.length })}</motion.h2>
        <button type="button" onClick={() => { setMinSpeed(0); setDesk(false); setQuiet(1); }} className="text-sm font-semibold underline">{t("reset")}</button>
      </div>
      <motion.ul layout className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {results.map((l, i) => (
            <motion.li key={l.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25, delay: Math.min(i, 6) * 0.03 }} className="overflow-hidden rounded-xl2 border border-line bg-white">
              <Link href={`/rooms/${l.slug}`} className="flex gap-4 p-4 hover:bg-canvas-soft/50">
                <SmartImage src={l.images[0]?.url ?? ""} alt={tr(l.title, locale)} width={96} height={96} className="h-24 w-24 shrink-0 rounded-xl" />
                <div className="min-w-0"><p className="truncate font-semibold">{tr(l.title, locale)}</p><p className="text-sm text-ink-muted">{tr_(l.region)} · {formatMoney(l.price, locale)}</p></div>
              </Link>
              <div className="border-t border-line p-4"><WorkMeters listing={l} compact /></div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <p className="mt-6 text-xs text-ink-muted">{t("fictional")}</p>
    </div>
  );
}
