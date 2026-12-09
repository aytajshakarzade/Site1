"use client";
import { CalendarDays, Map, Plus, Trash2, X, Trophy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { usePlans, type TripPlan } from "@/hooks/usePlans";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/components/providers/AuthProvider";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { RangeCalendar } from "@/components/ui/RangeCalendar";
import { Button } from "@/components/ui/Button";
import { SmartImage } from "@/components/ui/SmartImage";
import { Buta } from "@/components/brand/Buta";
import { quote } from "@/lib/pricing";
import type { Listing } from "@/lib/types";
import { formatDate, formatMoney, nightsBetween, tr } from "@/lib/utils";

export function PlansView({ listings }: { listings: Listing[] }) {
  const t = useTranslations("plans");
  const tn = useTranslations("nav");
  const tr_ = useTranslations("regions");
  const tc = useTranslations("calendar");
  const locale = useLocale();
  const { user } = useAuth();
  const { plans, create, setDates, addListing, removeListing, remove, synced } = usePlans();
  const { ids: favIds } = useFavorites();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [range, setRange] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const [datesFor, setDatesFor] = useState<TripPlan | null>(null);
  const [favFor, setFavFor] = useState<TripPlan | null>(null);
  const [del, setDel] = useState<TripPlan | null>(null);
  const byId = (id: string) => listings.find((l) => l.id === id);
  const fmt = (d: string) => formatDate(d, locale, { day: "numeric", month: "short" });

  return (
    <div className="mx-auto max-w-[1120px] px-5 py-10 md:px-10">
      <div className="relative overflow-hidden rounded-xl2 bg-brand-soft p-6 md:p-10">
        <Buta className="absolute -right-8 -top-10 w-[260px] rotate-12 text-brand/20 md:w-[340px]" />
        <div className="relative max-w-xl">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-ink-muted">{t("subtitle")}</p>
          <p className="mt-1 text-xs text-ink-muted">{user && synced ? t("synced") : t("localNote")}</p>
          <Button className="mt-6" onClick={() => setCreating(true)}><Plus className="h-4 w-4" />{t("new")}</Button>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="mt-12 max-w-md"><span className="grid h-14 w-14 place-items-center rounded-full bg-canvas-soft"><Map className="h-6 w-6" /></span><h2 className="mt-4 text-[22px] font-semibold">{t("empty")}</h2><p className="mt-1 text-ink-muted">{t("emptyHint")}</p></div>
      ) : (
        <ul className="mt-10 space-y-8">
          <AnimatePresence initial={false}>
            {plans.map((p) => {
              const nights = nightsBetween(p.checkIn, p.checkOut);
              const items = p.listingIds.map(byId).filter(Boolean) as Listing[];
              const cheapest = nights && items.length > 1 ? items.reduce((a, b) => (a.price <= b.price ? a : b)) : null;
              return (
                <motion.li key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="rounded-xl2 border border-line p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-semibold">{p.name}</h2>
                      <button type="button" onClick={() => { setDatesFor(p); setRange({ a: p.checkIn, b: p.checkOut }); }} className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-muted underline-offset-4 hover:underline">
                        <CalendarDays className="h-4 w-4" />{p.checkIn && p.checkOut ? `${fmt(p.checkIn)} – ${fmt(p.checkOut)}` : t("noDates")}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setFavFor(p)}><Plus className="h-3.5 w-3.5" />{t("addFromFav")}</Button>
                      <button type="button" onClick={() => setDel(p)} aria-label={t("delete")} className="grid h-9 w-9 place-items-center rounded-full text-[#C13515] hover:bg-[#FFF8F6]"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  {items.length === 0 ? <p className="mt-4 text-sm text-ink-muted">{t("emptyHint")}</p> : (
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((l) => {
                        const q = quote(l.price, nights);
                        const qs = p.checkIn && p.checkOut ? `?checkIn=${p.checkIn}&checkOut=${p.checkOut}` : "";
                        return (
                          <motion.li layout key={l.id} className="relative flex gap-3 rounded-xl border border-line p-3">
                            <SmartImage src={l.images[0]?.url ?? ""} alt={tr(l.title, locale)} width={80} height={80} className="h-20 w-20 shrink-0 rounded-lg" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate pr-6 text-sm font-semibold">{tr(l.title, locale)}</p>
                              <p className="text-xs text-ink-muted">{tr_(l.region)} · {formatMoney(l.price, locale)}</p>
                              {nights > 0 && <p className="mt-1 text-xs font-semibold">{t("estimate", { nights, total: formatMoney(q.total, locale) })}</p>}
                              {cheapest?.id === l.id && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[10px] font-semibold text-[#1B5E20]"><Trophy className="h-3 w-3" />{t("cheapest")}</p>}
                              <Link href={`/rooms/${l.slug}${qs}`} className="mt-1 block text-xs font-semibold underline">{t("book")}</Link>
                            </div>
                            <button type="button" onClick={() => { removeListing(p.id, l.id); toast(t("removed")); }} aria-label={t("remove")} className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full hover:bg-canvas-soft"><X className="h-3.5 w-3.5" /></button>
                          </motion.li>
                        );
                      })}
                    </ul>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title={t("new")} closeLabel={tn("close")} size="lg"
        footer={<div className="flex justify-end"><Button variant="dark" disabled={!name.trim()} onClick={() => { create(name, range.a, range.b && range.a ? range.b : null); setCreating(false); setName(""); setRange({ a: null, b: null }); }}>{t("create")}</Button></div>}>
        <div className="space-y-5 p-6">
          <div><label htmlFor="pn" className="mb-1.5 block text-sm font-semibold">{t("name")}</label><input id="pn" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={t("namePh")} className="h-11 w-full rounded-lg border border-[#B0B0B0] px-3 outline-none focus:border-2 focus:border-ink" /></div>
          <div><p className="mb-2 text-sm font-semibold">{t("dates")}</p><RangeCalendar checkIn={range.a} checkOut={range.b} onChange={(a, b) => setRange({ a, b })} /></div>
        </div>
      </Modal>
      <Modal open={!!datesFor} onClose={() => setDatesFor(null)} title={t("dates")} closeLabel={tn("close")} size="lg"
        footer={<div className="flex justify-end"><Button variant="dark" onClick={() => { if (datesFor) setDates(datesFor.id, range.a, range.a && range.b ? range.b : null); setDatesFor(null); }}>{tc("done")}</Button></div>}>
        <div className="p-6"><RangeCalendar checkIn={range.a} checkOut={range.b} onChange={(a, b) => setRange({ a, b })} /></div>
      </Modal>
      <Modal open={!!favFor} onClose={() => setFavFor(null)} title={t("addFromFav")} closeLabel={tn("close")} size="sm">
        <ul className="space-y-2 p-6">
          {favIds.map(byId).filter(Boolean).map((l) => {
            const has = favFor?.listingIds.includes(l!.id);
            return <li key={l!.id}><button type="button" disabled={has} onClick={() => { if (favFor) { addListing(favFor.id, l!.id); setFavFor({ ...favFor, listingIds: [...favFor.listingIds, l!.id] }); } }} className="flex w-full items-center gap-3 rounded-xl border border-line p-2 text-left hover:border-ink disabled:opacity-50"><SmartImage src={l!.images[0]?.url ?? ""} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-lg" /><span className="min-w-0 truncate text-sm font-semibold">{tr(l!.title, locale)}</span>{has && <span className="ml-auto text-xs text-ink-muted">✓</span>}</button></li>;
          })}
          {favIds.length === 0 && <li className="text-sm text-ink-muted"><Link href="/search" className="underline">{tn("explore")}</Link></li>}
        </ul>
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { remove(del.id); toast(t("deleted")); } setDel(null); }} title={t("deleteTitle", { name: del?.name ?? "" })} text={t("deleteText")} confirmLabel={t("delete")} cancelLabel={tn("close")} closeLabel={tn("close")} />
    </div>
  );
}
