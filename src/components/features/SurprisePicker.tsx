"use client";
import { Gift, Shuffle, Star } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { SmartImage } from "@/components/ui/SmartImage";
import { Counter } from "@/components/ui/Counter";
import { Button } from "@/components/ui/Button";
import { Buta } from "@/components/brand/Buta";
import { REGIONS, type Listing, type Region } from "@/lib/types";
import { cn, formatMoney, formatNumber, tr } from "@/lib/utils";

export function SurprisePicker({ listings }: { listings: Listing[] }) {
  const t = useTranslations("surprise");
  const ts = useTranslations("search");
  const tr_ = useTranslations("regions");
  const tt = useTranslations("types");
  const locale = useLocale();
  const reduce = useReducedMotion();
  const [region, setRegion] = useState<Region | "">("");
  const [guests, setGuests] = useState(2);
  const [budget, setBudget] = useState(150);
  const [pick, setPick] = useState<Listing | null>(null);
  const [shuffling, setShuffling] = useState<Listing | null>(null);
  const [tried, setTried] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pool = useMemo(() => listings.filter((l) => (!region || l.region === region) && l.maxGuests >= guests && l.price <= budget), [listings, region, guests, budget]);

  const go = () => {
    setTried(true);
    if (!pool.length) return setPick(null);
    const candidates = pool.filter((l) => l.id !== pick?.id);
    const final = (candidates.length ? candidates : pool)[Math.floor(Math.random() * (candidates.length || pool.length))];
    if (reduce) return setPick(final);
    setPick(null);
    let n = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      n++;
      setShuffling(pool[n % pool.length]);
      if (n > 10) { clearInterval(timer.current!); setShuffling(null); setPick(final); }
    }, 90);
  };
  const shown = shuffling ?? pick;

  return (
    <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-10 md:px-10 lg:grid-cols-[400px_1fr]">
      <div>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-brand"><Gift className="h-6 w-6" /></span>
        <h1 className="mt-4 text-[32px] font-bold leading-tight tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-ink-muted">{t("subtitle")}</p>
        <div className="mt-8 space-y-6 rounded-xl2 border border-line p-5">
          <div>
            <p className="mb-2 text-sm font-semibold">{t("region")}</p>
            <div className="flex flex-wrap gap-2">
              {(["", ...REGIONS] as const).map((r) => <button key={r || "any"} type="button" aria-pressed={region === r} onClick={() => setRegion(r)} className={cn("rounded-full border px-3 py-1.5 text-sm transition", region === r ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{r ? tr_(r) : t("anyRegion")}</button>)}
            </div>
          </div>
          <div className="flex items-center justify-between"><span className="text-sm font-semibold">{t("guests")}</span><Counter value={guests} min={1} max={12} onChange={setGuests} decLabel={ts("decrease")} incLabel={ts("increase")} /></div>
          <div>
            <label htmlFor="s-budget" className="flex justify-between text-sm font-semibold"><span>{t("budget")}</span><span className="tabular-nums">{formatMoney(budget, locale)}</span></label>
            <input id="s-budget" type="range" min={50} max={400} step={10} value={budget} onChange={(e) => setBudget(+e.target.value)} className="mt-3 h-8 w-full" style={{ background: `linear-gradient(to right,#222 ${((budget - 50) / 350) * 100}%,#ddd ${((budget - 50) / 350) * 100}%) center/100% 2px no-repeat` }} />
          </div>
          <p className="text-sm text-ink-muted" aria-live="polite">{t("match", { count: pool.length })}</p>
          <Button size="lg" className="w-full" onClick={go} disabled={!!shuffling}><Shuffle className="h-4 w-4" />{pick ? t("again") : t("go")}</Button>
        </div>
      </div>
      <div className="relative grid min-h-[420px] place-items-center overflow-hidden rounded-xl2 bg-canvas-soft p-6">
        <Buta className="absolute -right-10 -top-6 w-[340px] rotate-12 text-brand/10" />
        <Buta mirror className="absolute -bottom-16 -left-12 w-[280px] -rotate-12 text-brand/10" />
        <AnimatePresence mode="wait">
          {shown ? (
            <motion.div key={shown.id + (shuffling ? "s" : "p")} initial={{ opacity: 0, rotateY: shuffling ? 0 : 90, scale: 0.95 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: shuffling ? 0.08 : 0.5, ease: [0.16, 1, 0.3, 1] }} className="relative w-full max-w-sm overflow-hidden rounded-xl2 bg-white shadow-float">
              <SmartImage src={shown.images[0]?.url ?? ""} alt={tr(shown.title, locale)} width={600} height={400} className="aspect-[3/2] w-full" />
              <div className="p-5">
                {!shuffling && <p className="text-xs font-bold uppercase tracking-wide text-brand">{t("yourPick")}</p>}
                <p className="mt-1 text-lg font-semibold">{tr(shown.title, locale)}</p>
                <p className="text-sm text-ink-muted">{tr_(shown.region)} · {tt(shown.type)} · <Star className="inline h-3 w-3 fill-ink" /> {formatNumber(shown.rating, locale, 2)}</p>
                <p className="mt-2"><span className="font-semibold">{formatMoney(shown.price, locale)}</span> / {ts("guests", { count: shown.maxGuests })}</p>
                {!shuffling && <Link href={`/rooms/${shown.slug}?guests=${guests}`} className="mt-4 inline-flex w-full justify-center rounded-lg bg-ink px-4 py-3 font-semibold text-white">{t("view")}</Link>}
              </div>
            </motion.div>
          ) : (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative max-w-xs text-center text-ink-muted">{tried && !pool.length ? t("none") : t("subtitle")}</motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
