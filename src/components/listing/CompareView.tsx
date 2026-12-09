"use client";
import { Check, Minus, Scale, Star, Trophy, BadgePercent, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCompare } from "@/hooks/useCompare";
import { SmartImage } from "@/components/ui/SmartImage";
import { AMENITIES, type Listing } from "@/lib/types";
import { AMENITY_NAMES } from "@/lib/amenity-names";
import { cn, formatMoney, formatNumber, tr } from "@/lib/utils";

export function CompareView({ listings }: { listings: Listing[] }) {
  const t = useTranslations("compare");
  const tr_ = useTranslations("regions");
  const tt = useTranslations("types");
  const locale = useLocale();
  const { ids, remove, clear } = useCompare();
  const items = ids.map((id) => listings.find((l) => l.id === id)).filter(Boolean) as Listing[];
  const minPrice = Math.min(...items.map((l) => l.price));
  const maxRating = Math.max(...items.map((l) => l.rating));

  if (!items.length)
    return (
      <div className="mx-auto max-w-page px-5 py-16 md:px-10 xl:px-20">
        <h1 className="text-[32px] font-semibold">{t("title")}</h1>
        <div className="mt-10 max-w-md">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand"><Scale className="h-6 w-6" /></span>
          <h2 className="mt-5 text-[22px] font-semibold">{t("empty")}</h2>
          <p className="mt-1 text-ink-muted">{t("emptyHint")}</p>
          <Link href="/search" className="mt-6 inline-flex rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("view")}</Link>
        </div>
      </div>
    );

  const rows: { label: string; render: (l: Listing) => React.ReactNode; best?: (l: Listing) => boolean }[] = [
    { label: t("price"), render: (l) => <span className="font-semibold">{formatMoney(l.price, locale)}</span>, best: (l) => items.length > 1 && l.price === minPrice },
    { label: t("rating"), render: (l) => <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-ink" />{formatNumber(l.rating, locale, 2)}</span>, best: (l) => items.length > 1 && l.rating === maxRating },
    { label: t("region"), render: (l) => tr_(l.region) },
    { label: t("type"), render: (l) => tt(l.type) },
    { label: t("capacity"), render: (l) => l.maxGuests },
    { label: t("bedrooms"), render: (l) => l.bedrooms },
    { label: t("beds"), render: (l) => l.beds },
    { label: t("bathrooms"), render: (l) => l.bathrooms },
  ];

  return (
    <div className="mx-auto max-w-page px-5 py-10 md:px-10 xl:px-20">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold">{t("title")}</h1>
        <button type="button" onClick={clear} className="text-sm font-semibold underline underline-offset-4">{t("clear")}</button>
      </div>
      <div className="no-scrollbar mt-8 overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[15px]">
          <thead>
            <tr>
              <th className="w-40 align-bottom" scope="col"><span className="sr-only">{t("title")}</span></th>
              <AnimatePresence initial={false}>
                {items.map((l) => (
                  <motion.th key={l.id} scope="col" layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="px-3 pb-4 align-top font-normal">
                    <div className="relative">
                      <SmartImage src={l.images[0]?.url ?? ""} alt={tr(l.title, locale)} width={400} height={300} className="aspect-[4/3] w-full rounded-card" />
                      <button type="button" onClick={() => remove(l.id)} aria-label={t("remove", { name: tr(l.title, locale) })} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white shadow"><X className="h-4 w-4" /></button>
                    </div>
                    <Link href={`/rooms/${l.slug}`} className="mt-3 block font-semibold hover:underline">{tr(l.title, locale)}</Link>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {items.length > 1 && l.price === minPrice && <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2 py-0.5 text-xs font-semibold text-[#1B5E20]"><BadgePercent className="h-3 w-3" />{t("lowest")}</span>}
                      {items.length > 1 && l.rating === maxRating && <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand"><Trophy className="h-3 w-3" />{t("highest")}</span>}
                    </div>
                  </motion.th>
                ))}
              </AnimatePresence>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="border-t border-line py-4 pr-3 font-semibold">{r.label}</th>
                {items.map((l) => <td key={l.id} className={cn("border-t border-line px-3 py-4", r.best?.(l) && "bg-brand-soft/60")}>{r.render(l)}</td>)}
              </tr>
            ))}
            <tr><th scope="row" colSpan={items.length + 1} className="border-t border-line pb-2 pt-6 text-lg font-semibold">{t("amenities")}</th></tr>
            {AMENITIES.map((a) => (
              <tr key={a}>
                <th scope="row" className="border-t border-line py-3 pr-3 font-normal text-ink-muted">{tr(AMENITY_NAMES[a], locale)}</th>
                {items.map((l) => <td key={l.id} className="border-t border-line px-3 py-3">{l.amenities.includes(a) ? <Check className="h-5 w-5 text-[#008A05]" aria-label="✓" /> : <Minus className="h-5 w-5 text-line" aria-label="—" />}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
