"use client";
import { SlidersHorizontal, X, SearchX, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { filterListings, filtersToQuery } from "@/lib/search";
import { AMENITIES, LISTING_TYPES, type Amenity, type Category, type Listing, type ListingType, type SearchFilters } from "@/lib/types";
import { AMENITY_NAMES } from "@/lib/amenity-names";
import { AMENITY_ICONS } from "@/lib/amenity-icons";
import { cn, formatDate, formatMoney, tr } from "@/lib/utils";
import { ListingCard } from "@/components/listing/ListingCard";
import { CategoryBar } from "@/components/home/CategoryBar";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Counter } from "@/components/ui/Counter";
import { PriceSlider } from "./PriceSlider";

type Busy = { listing_id: string; check_in: string; check_out: string }[];
export const PRICE_MIN = 0;
export const PRICE_MAX = 400;

export function SearchResults({ listings, initial, busy }: { listings: Listing[]; initial: SearchFilters; busy: Busy }) {
  const t = useTranslations("filters");
  const tc = useTranslations("categories");
  const tr_ = useTranslations("regions");
  const tt = useTranslations("types");
  const ts = useTranslations("search");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [f, setF] = useState<SearchFilters>(initial);
  const [draft, setDraft] = useState<SearchFilters>(initial);
  const [open, setOpen] = useState(false);
  const initialKey = JSON.stringify(initial);
  // Sync when the URL changes from outside (header search, back/forward).
  useEffect(() => { setF(JSON.parse(initialKey)); }, [initialKey]);

  const apply = (next: SearchFilters) => {
    setF(next);
    const q = filtersToQuery(next);
    startTransition(() => router.replace(`/search${q ? `?${q}` : ""}`, { scroll: false }));
  };
  const results = useMemo(() => filterListings(listings, f, busy), [listings, f, busy]);
  const draftCount = useMemo(() => filterListings(listings, draft, busy).length, [listings, draft, busy]);
  const passQuery = new URLSearchParams({ ...(f.checkIn && f.checkOut ? { checkIn: f.checkIn, checkOut: f.checkOut } : {}), ...(f.guests ? { guests: String(f.guests) } : {}) }).toString();

  const chips: { key: string; label: string; clear: () => SearchFilters }[] = [];
  if (f.region) chips.push({ key: "region", label: tr_(f.region), clear: () => ({ ...f, region: undefined }) });
  if (f.checkIn && f.checkOut) chips.push({ key: "dates", label: t("chipDates", { from: formatDate(f.checkIn, locale, { day: "numeric", month: "short" }), to: formatDate(f.checkOut, locale, { day: "numeric", month: "short" }) }), clear: () => ({ ...f, checkIn: undefined, checkOut: undefined }) });
  if (f.guests) chips.push({ key: "guests", label: t("chipGuests", { count: f.guests }), clear: () => ({ ...f, guests: undefined }) });
  if (f.minPrice != null || f.maxPrice != null) chips.push({ key: "price", label: t("chipPrice", { min: formatMoney(f.minPrice ?? PRICE_MIN, locale), max: formatMoney(f.maxPrice ?? PRICE_MAX, locale) }), clear: () => ({ ...f, minPrice: undefined, maxPrice: undefined }) });
  f.types?.forEach((ty) => chips.push({ key: `t-${ty}`, label: tt(ty), clear: () => ({ ...f, types: f.types!.filter((x) => x !== ty) }) }));
  f.amenities?.forEach((a) => chips.push({ key: `a-${a}`, label: tr(AMENITY_NAMES[a], locale), clear: () => ({ ...f, amenities: f.amenities!.filter((x) => x !== a) }) }));
  if (f.minRating) chips.push({ key: "rating", label: `★ ${t("ratingAtLeast", { rating: f.minRating })}`, clear: () => ({ ...f, minRating: undefined }) });

  const resetAll = () => apply({ sort: f.sort, category: undefined });
  const advancedCount = (f.types?.length ?? 0) + (f.amenities?.length ?? 0) + (f.minPrice != null || f.maxPrice != null ? 1 : 0) + (f.minRating ? 1 : 0) + (f.guests ? 1 : 0);
  const toggleIn = <T,>(arr: T[] | undefined, v: T) => (arr?.includes(v) ? arr.filter((x) => x !== v) : [...(arr ?? []), v]);

  return (
    <div className="mx-auto max-w-page px-5 md:px-10 xl:px-20">
      <div className="sticky top-20 z-30 -mx-5 flex items-center gap-4 border-b border-line bg-white/95 px-5 backdrop-blur md:-mx-10 md:px-10 xl:-mx-20 xl:px-20">
        <div className="min-w-0 flex-1"><CategoryBar value={(f.category ?? "all") as Category} onChange={(c) => apply({ ...f, category: c === "all" ? undefined : c })} layoutId="search-cat" /></div>
        <button type="button" onClick={() => { setDraft(f); setOpen(true); }} className="relative flex shrink-0 items-center gap-2 rounded-xl border border-line px-4 py-3 text-xs font-semibold transition hover:border-ink hover:bg-canvas-soft">
          <SlidersHorizontal className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{t("open")}</span>
          {advancedCount > 0 && <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] text-white">{advancedCount}</span>}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-6">
        <h1 className="text-lg font-semibold" aria-live="polite">
          <motion.span key={results.length} initial={false} animate={{ opacity: [0.4, 1] }} className="inline-block">{t("results", { count: results.length })}</motion.span>
          {f.region && <span className="font-normal text-ink-muted"> {t("resultsIn", { region: tr_(f.region) })}</span>}
        </h1>
        <label className="relative flex items-center gap-2 text-sm">
          <span className="text-ink-muted">{t("sort")}</span>
          <select value={f.sort ?? "recommended"} onChange={(e) => apply({ ...f, sort: e.target.value as SearchFilters["sort"] })} className="appearance-none rounded-full border border-line bg-white py-2 pl-4 pr-9 font-semibold hover:border-ink">
            <option value="recommended">{t("sortRecommended")}</option>
            <option value="price_asc">{t("sortPriceAsc")}</option>
            <option value="price_desc">{t("sortPriceDesc")}</option>
            <option value="rating">{t("sortRating")}</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4" aria-hidden />
        </label>
      </div>

      {(chips.length > 0 || f.category) && (
        <div className="flex flex-wrap items-center gap-2 pt-4">
          <AnimatePresence initial={false}>
            {f.category && (
              <motion.button layout key="cat" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} type="button" onClick={() => apply({ ...f, category: undefined })} aria-label={t("remove", { label: tc(f.category) })} className="flex h-8 items-center gap-1.5 rounded-full border border-ink bg-canvas-soft px-3 text-sm">
                {tc(f.category)} <X className="h-3.5 w-3.5" />
              </motion.button>
            )}
            {chips.map((c) => (
              <motion.button layout key={c.key} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.18 }} type="button" onClick={() => apply(c.clear())} aria-label={t("remove", { label: c.label })} className="flex h-8 items-center gap-1.5 rounded-full border border-ink bg-canvas-soft px-3 text-sm">
                {c.label} <X className="h-3.5 w-3.5" />
              </motion.button>
            ))}
          </AnimatePresence>
          <button type="button" onClick={resetAll} className="px-2 text-sm font-semibold underline underline-offset-4">{t("clearAll")}</button>
        </div>
      )}

      {results.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-canvas-soft"><SearchX className="h-7 w-7" /></span>
          <h2 className="mt-5 text-xl font-semibold">{t("noResults")}</h2>
          <p className="mt-1 text-ink-muted">{t("noResultsHint")}</p>
          <Button variant="secondary" className="mt-6" onClick={() => apply({})}>{t("reset")}</Button>
        </motion.div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-x-6 gap-y-10 pt-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {results.map((l, i) => (
              <motion.div key={l.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.22 }}>
                <ListingCard listing={l} index={i} priority={i < 4} query={passQuery} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("title")}
        closeLabel={tn("close")}
        footer={
          <div className="flex items-center justify-between gap-4">
            <button type="button" className="text-[15px] font-semibold underline underline-offset-4" onClick={() => setDraft({ region: draft.region, checkIn: draft.checkIn, checkOut: draft.checkOut, sort: draft.sort, category: draft.category })}>{t("clearAll")}</button>
            <Button variant="dark" size="lg" onClick={() => { apply(draft); setOpen(false); }}>
              <motion.span key={draftCount} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{t("show", { count: draftCount })}</motion.span>
            </Button>
          </div>
        }
      >
        <div className="divide-y divide-line px-6">
          <section className="py-7">
            <div className="flex items-center justify-between">
              <div><h3 className="text-[22px] font-semibold">{ts("guestsLabel")}</h3><p className="text-sm text-ink-muted">{ts("guestsHint")}</p></div>
              <Counter value={draft.guests ?? 0} onChange={(n) => setDraft({ ...draft, guests: n || undefined })} decLabel={ts("decrease")} incLabel={ts("increase")} />
            </div>
          </section>
          <section className="py-7">
            <h3 className="text-[22px] font-semibold">{t("price")}</h3>
            <p className="mb-6 text-sm text-ink-muted">{t("priceHint")}</p>
            <PriceSlider min={PRICE_MIN} max={PRICE_MAX} value={[draft.minPrice ?? PRICE_MIN, draft.maxPrice ?? PRICE_MAX]} labels={{ min: t("min"), max: t("max") }}
              onChange={([lo, hi]) => setDraft({ ...draft, minPrice: lo > PRICE_MIN ? lo : undefined, maxPrice: hi < PRICE_MAX ? hi : undefined })} />
          </section>
          <section className="py-7">
            <h3 className="mb-4 text-[22px] font-semibold">{t("type")}</h3>
            <div className="flex flex-wrap gap-2">
              {LISTING_TYPES.map((ty: ListingType) => {
                const on = draft.types?.includes(ty);
                return <button key={ty} type="button" aria-pressed={on} onClick={() => setDraft({ ...draft, types: toggleIn(draft.types, ty) })} className={cn("rounded-full border px-4 py-2 text-sm transition", on ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{tt(ty)}</button>;
              })}
            </div>
          </section>
          <section className="py-7">
            <h3 className="mb-4 text-[22px] font-semibold">{t("amenities")}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {AMENITIES.map((a: Amenity) => {
                const on = draft.amenities?.includes(a);
                const Icon = AMENITY_ICONS[a];
                return (
                  <button key={a} type="button" aria-pressed={on} onClick={() => setDraft({ ...draft, amenities: toggleIn(draft.amenities, a) })} className={cn("flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm transition", on ? "border-2 border-ink bg-canvas-soft" : "border-line hover:border-ink")}>
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={1.6} /> <span className="truncate">{tr(AMENITY_NAMES[a], locale)}</span>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="py-7">
            <h3 className="mb-4 text-[22px] font-semibold">{t("rating")}</h3>
            <div className="flex flex-wrap gap-2">
              {[undefined, 4.7, 4.8, 4.9].map((r) => (
                <button key={String(r)} type="button" aria-pressed={draft.minRating === r} onClick={() => setDraft({ ...draft, minRating: r })} className={cn("rounded-full border px-4 py-2 text-sm transition", draft.minRating === r ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>
                  {r ? `★ ${t("ratingAtLeast", { rating: r })}` : t("any")}
                </button>
              ))}
            </div>
          </section>
        </div>
      </Modal>
    </div>
  );
}
