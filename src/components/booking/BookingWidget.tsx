"use client";
import { Star, ChevronDown, AlertCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAuthModal } from "@/components/auth/AuthModalProvider";
import { draftStore } from "@/lib/local-store";
import { validateBooking, type BookingError } from "@/lib/booking-validate";
import { quote } from "@/lib/pricing";
import { cn, formatDate, formatMoney, formatNumber, nightsBetween } from "@/lib/utils";
import { RangeCalendar } from "@/components/ui/RangeCalendar";
import { Counter } from "@/components/ui/Counter";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import type { Listing } from "@/lib/types";

type Busy = { check_in: string; check_out: string }[];
type Props = { listing: Pick<Listing, "id" | "slug" | "price" | "maxGuests" | "rating" | "reviews">; busy: Busy; initial: { checkIn?: string; checkOut?: string; guests?: number }; onChange?: (s: { nights: number; guests: number }) => void };

export function BookingWidget({ listing, busy, initial, onChange }: Props) {
  const t = useTranslations("booking");
  const ts = useTranslations("search");
  const tl = useTranslations("listing");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const { user, configured } = useAuth();
  const { openAuth } = useAuthModal();

  const [checkIn, setCheckIn] = useState<string | null>(initial.checkIn ?? null);
  const [checkOut, setCheckOut] = useState<string | null>(initial.checkOut ?? null);
  const [guests, setGuests] = useState(Math.min(Math.max(1, initial.guests ?? 1), listing.maxGuests));
  const [panel, setPanel] = useState<"dates" | "guests" | null>(null);
  const [error, setError] = useState<BookingError | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Restore an unfinished draft for this listing (e.g. user came back after closing the auth modal).
  useEffect(() => {
    const d = draftStore.get();
    if (d && d.listingId === listing.id && !initial.checkIn) {
      setCheckIn(d.checkIn); setCheckOut(d.checkOut); setGuests(Math.min(d.guests, listing.maxGuests));
    }
  }, [listing.id, listing.maxGuests, initial.checkIn]);

  const nights = nightsBetween(checkIn, checkOut);
  const q = quote(listing.price, nights);
  useEffect(() => onChange?.({ nights, guests }), [nights, guests, onChange]);
  useEffect(() => { setError(null); }, [checkIn, checkOut, guests]);

  useEffect(() => {
    if (!panel) return;
    const h = (e: MouseEvent) => panelRef.current && !panelRef.current.contains(e.target as Node) && setPanel(null);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [panel]);

  const reserve = () => {
    const err = validateBooking({ checkIn, checkOut, guests, maxGuests: listing.maxGuests, busy });
    if (err) { setError(err); if (err === "errDates") setPanel("dates"); return; }
    draftStore.set({ listingId: listing.id, slug: listing.slug, checkIn: checkIn!, checkOut: checkOut!, guests, savedAt: Date.now() });
    const qs = new URLSearchParams({ listing: listing.slug, checkIn: checkIn!, checkOut: checkOut!, guests: String(guests) }).toString();
    const next = `/${locale}/checkout?${qs}`;
    setMobileOpen(false);
    if (user) return router.push(`/checkout?${qs}`);
    if (!configured) return router.push(`/login?next=${encodeURIComponent(next)}`);
    openAuth({ mode: "login", next, message: t("authMessage") });
  };

  const money = (n: number) => formatMoney(n, locale);
  const dateLabel = (d: string | null) => (d ? formatDate(d, locale, { day: "numeric", month: "short", year: "numeric" }) : t("addDate"));

  const form = (
    <div ref={panelRef} className="relative">
      <div className="overflow-hidden rounded-xl border border-[#B0B0B0]">
        <button type="button" onClick={() => setPanel(panel === "dates" ? null : "dates")} aria-expanded={panel === "dates"} className="grid w-full grid-cols-2 text-left">
          <span className="border-r border-[#B0B0B0] p-3"><span className="block text-[10px] font-bold uppercase">{t("checkIn")}</span><span className={cn("text-sm", !checkIn && "text-ink-muted")}>{dateLabel(checkIn)}</span></span>
          <span className="p-3"><span className="block text-[10px] font-bold uppercase">{t("checkOut")}</span><span className={cn("text-sm", !checkOut && "text-ink-muted")}>{dateLabel(checkOut)}</span></span>
        </button>
        <button type="button" onClick={() => setPanel(panel === "guests" ? null : "guests")} aria-expanded={panel === "guests"} className="flex w-full items-center justify-between border-t border-[#B0B0B0] p-3 text-left">
          <span><span className="block text-[10px] font-bold uppercase">{t("guests")}</span><span className="text-sm">{ts("guests", { count: guests })}</span></span>
          <ChevronDown className={cn("h-5 w-5 transition-transform", panel === "guests" && "rotate-180")} />
        </button>
      </div>
      <AnimatePresence>
        {panel && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
            className={cn("z-30 mt-2 rounded-xl2 border border-line bg-white p-5 shadow-float lg:absolute lg:right-0", panel === "dates" ? "lg:w-[680px]" : "lg:w-full")}>
            {panel === "dates" ? (
              <RangeCalendar checkIn={checkIn} checkOut={checkOut} busy={busy} onChange={(a, b) => { setCheckIn(a); setCheckOut(b); if (a && b) setPanel(null); }} />
            ) : (
              <div>
                <div className="flex items-center justify-between"><span className="font-semibold">{t("guests")}</span><Counter value={guests} min={1} max={listing.maxGuests} onChange={setGuests} decLabel={ts("decrease")} incLabel={ts("increase")} /></div>
                <p className="mt-3 text-xs text-ink-muted">{t("maxGuests", { count: listing.maxGuests })}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {error && (
          <motion.p role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 flex items-start gap-2 text-sm text-[#C13515]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {t(error, { max: listing.maxGuests })}
          </motion.p>
        )}
      </AnimatePresence>
      <Button size="lg" className="mt-4 w-full bg-gradient-to-r from-[#E61E4D] to-[#D70466] hover:from-[#D70466] hover:to-[#BD1E59]" onClick={reserve}>
        {nights ? t("reserve") : t("checkAvailability")}
      </Button>
      <p className="mt-3 text-center text-sm text-ink-muted">{t("noCharge")}</p>
      <AnimatePresence initial={false}>
        {nights > 0 && (
          <motion.dl initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-5 space-y-3 text-[15px]">
              <div className="flex justify-between"><dt className="underline">{t("nightsLine", { price: money(listing.price), count: nights })}</dt><dd><AnimatedNumber value={q.subtotal} format={money} /></dd></div>
              <div className="flex justify-between"><dt className="underline">{t("serviceFee")}</dt><dd><AnimatedNumber value={q.serviceFee} format={money} /></dd></div>
              <div className="flex justify-between border-t border-line pt-4 font-semibold"><dt>{t("total")}</dt><dd><AnimatedNumber value={q.total} format={money} /></dd></div>
            </div>
          </motion.dl>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <>
      <div className="sticky top-28 hidden rounded-xl2 border border-line p-6 shadow-card lg:block">
        <div className="mb-5 flex items-baseline justify-between gap-2">
          <p><span className="text-[22px] font-semibold">{money(listing.price)}</span> <span>{t("night")}</span></p>
          <p className="flex items-center gap-1 text-sm"><Star className="h-3.5 w-3.5 fill-ink" />{formatNumber(listing.rating, locale, 2)} · <span className="text-ink-muted underline">{tl("reviews", { count: listing.reviews.length })}</span></p>
        </div>
        {form}
      </div>

      {/* Mobile fixed booking bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-line bg-white px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="min-w-0">
          <p><span className="font-semibold">{money(listing.price)}</span> {t("night")}</p>
          <p className="text-sm text-ink-muted underline">{nights ? `${formatDate(checkIn!, locale, { day: "numeric", month: "short" })} – ${formatDate(checkOut!, locale, { day: "numeric", month: "short" })} · ${money(q.total)}` : t("selectDates")}</p>
        </div>
        <Button size="lg" className="shrink-0 whitespace-nowrap" onClick={() => (nights ? reserve() : setMobileOpen(true))}>{t("reserve")}</Button>
      </div>
      <Modal open={mobileOpen} onClose={() => setMobileOpen(false)} title={money(listing.price) + " / " + t("night")} closeLabel={tn("close")}>
        <div className="p-5">{form}</div>
      </Modal>
    </>
  );
}
