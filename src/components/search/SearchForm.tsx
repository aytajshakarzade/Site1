"use client";
import { Search, MapPin } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { REGIONS, type Region } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { RangeCalendar } from "@/components/ui/RangeCalendar";
import { Counter } from "@/components/ui/Counter";

type Field = "where" | "dates" | "who" | null;
export type SearchValues = { region?: Region; checkIn?: string; checkOut?: string; guests?: number };

export function SearchForm({ initial = {}, onDone, regionCounts, className }: { initial?: SearchValues; onDone?: () => void; regionCounts?: Partial<Record<Region, number>>; className?: string }) {
  const t = useTranslations("search");
  const tr = useTranslations("regions");
  const locale = useLocale();
  const router = useRouter();
  const [active, setActive] = useState<Field>(null);
  const [v, setV] = useState<SearchValues>(initial);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) setActive(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, []);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = new URLSearchParams();
    if (v.region) q.set("region", v.region);
    if (v.checkIn && v.checkOut) { q.set("checkIn", v.checkIn); q.set("checkOut", v.checkOut); }
    if (v.guests) q.set("guests", String(v.guests));
    setActive(null);
    onDone?.();
    router.push(`/search${q.size ? `?${q}` : ""}`);
  };

  const fmt = (d?: string) => (d ? formatDate(d, locale, { day: "numeric", month: "short" }) : t("addDates"));
  const seg = (f: Exclude<Field, null>) =>
    cn(
      "relative flex min-w-0 flex-1 flex-col items-start rounded-full px-6 py-3.5 text-left transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink",
      active === f ? "bg-white shadow-search" : "hover:bg-[#EBEBEB]",
    );

  return (
    <div ref={root} className={cn("relative w-full", className)}>
      <form onSubmit={submit} role="search" className={cn("flex flex-col gap-2 rounded-3xl border border-line bg-white p-2 shadow-search md:flex-row md:items-center md:gap-0 md:rounded-full md:p-0", active && "md:bg-[#EBEBEB]")}>
        <button type="button" className={cn(seg("where"), "md:flex-[1.3]")} onClick={() => setActive(active === "where" ? null : "where")} aria-expanded={active === "where"}>
          <span className="text-xs font-semibold">{t("where")}</span>
          <span className={cn("w-full truncate text-sm", v.region ? "text-ink" : "text-ink-muted")}>{v.region ? tr(v.region) : t("whereHint")}</span>
        </button>
        <span className="hidden h-8 w-px bg-line md:block" aria-hidden />
        <button type="button" className={seg("dates")} onClick={() => setActive(active === "dates" ? null : "dates")} aria-expanded={active === "dates"}>
          <span className="text-xs font-semibold">{t("checkIn")}</span>
          <span className={cn("truncate text-sm", v.checkIn ? "text-ink" : "text-ink-muted")}>{fmt(v.checkIn)}</span>
        </button>
        <span className="hidden h-8 w-px bg-line md:block" aria-hidden />
        <button type="button" className={seg("dates")} onClick={() => setActive(active === "dates" ? null : "dates")} aria-expanded={active === "dates"}>
          <span className="text-xs font-semibold">{t("checkOut")}</span>
          <span className={cn("truncate text-sm", v.checkOut ? "text-ink" : "text-ink-muted")}>{fmt(v.checkOut)}</span>
        </button>
        <span className="hidden h-8 w-px bg-line md:block" aria-hidden />
        <div className={cn(seg("who"), "flex-row items-center gap-2 pr-2 md:flex-[1.2]")}>
          <button type="button" className="flex min-w-0 flex-1 flex-col items-start text-left" onClick={() => setActive(active === "who" ? null : "who")} aria-expanded={active === "who"}>
            <span className="text-xs font-semibold">{t("who")}</span>
            <span className={cn("truncate text-sm", v.guests ? "text-ink" : "text-ink-muted")}>{v.guests ? t("guests", { count: v.guests }) : t("addGuests")}</span>
          </button>
          <motion.button
            type="submit"
            layout
            whileTap={{ scale: 0.96 }}
            className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-4 font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <Search className="h-4 w-4" strokeWidth={3} aria-hidden />
            <span className={cn(active ? "inline" : "md:sr-only")}>{t("search")}</span>
          </motion.button>
        </div>
      </form>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className={cn(
              "z-50 mt-3 w-full rounded-3xl border border-line bg-white p-4 text-ink shadow-float sm:p-6 md:absolute md:top-full md:rounded-[32px]",
              active === "where" && "md:left-0 md:w-[460px]",
              active === "dates" && "md:inset-x-0 md:mx-auto md:w-full md:max-w-[820px]",
              active === "who" && "md:right-0 md:w-[380px]",
            )}
          >
            {active === "where" && (
              <ul className="grid grid-cols-2 gap-2" aria-label={t("where")}>
                <li className="col-span-2">
                  <button type="button" onClick={() => { setV({ ...v, region: undefined }); setActive("dates"); }} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-canvas-soft", !v.region && "bg-canvas-soft")}>
                    <span className="grid h-11 w-11 place-items-center rounded-lg bg-canvas-soft"><MapPin className="h-5 w-5" /></span>
                    <span className="text-[15px]">{t("anyRegion")}</span>
                  </button>
                </li>
                {REGIONS.map((r) => (
                  <li key={r}>
                    <button type="button" onClick={() => { setV({ ...v, region: r }); setActive("dates"); }} className={cn("flex w-full flex-col items-start rounded-xl px-3 py-2.5 text-left hover:bg-canvas-soft", v.region === r && "bg-brand-soft")}>
                      <span className="text-[15px] font-medium">{tr(r)}</span>
                      {regionCounts?.[r] != null && <span className="text-xs text-ink-muted">{regionCounts[r]}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {active === "dates" && (
              <RangeCalendar
                checkIn={v.checkIn}
                checkOut={v.checkOut}
                onChange={(ci, co) => { setV({ ...v, checkIn: ci ?? undefined, checkOut: co ?? undefined }); if (ci && co) setActive("who"); }}
              />
            )}
            {active === "who" && (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{t("guestsLabel")}</p>
                  <p className="text-sm text-ink-muted">{t("guestsHint")}</p>
                </div>
                <Counter value={v.guests ?? 0} min={0} max={16} onChange={(n) => setV({ ...v, guests: n || undefined })} decLabel={t("decrease")} incLabel={t("increase")} />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
