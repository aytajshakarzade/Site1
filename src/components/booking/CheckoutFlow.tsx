"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronLeft, Info, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Link, useRouter } from "@/i18n/navigation";
import { draftStore } from "@/lib/local-store";
import { validateBooking } from "@/lib/booking-validate";
import { quote } from "@/lib/pricing";
import { cn, formatDate, formatMoney, formatNumber, nightsBetween, tr } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { SmartImage } from "@/components/ui/SmartImage";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Modal } from "@/components/ui/Modal";
import { RangeCalendar } from "@/components/ui/RangeCalendar";
import { Counter } from "@/components/ui/Counter";
import { Field, TextArea } from "@/components/auth/Field";
import { BudgetCalculator } from "./BudgetCalculator";
import type { Listing } from "@/lib/types";

type Busy = { check_in: string; check_out: string }[];
type Props = { listing: Listing; busy: Busy; initial: { checkIn: string; checkOut: string; guests: number }; profile: { full_name: string | null; email: string | null; phone: string | null } };

export function CheckoutFlow({ listing, busy, initial, profile }: Props) {
  const t = useTranslations("checkout");
  const tb = useTranslations("booking");
  const ts = useTranslations("search");
  const tv = useTranslations("validation");
  const tn = useTranslations("nav");
  const tl = useTranslations("listing");
  const tr_ = useTranslations("regions");
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [trip, setTrip] = useState(initial);
  const [edit, setEdit] = useState<"dates" | "guests" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const idem = useRef<string>(typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}`);
  const nights = nightsBetween(trip.checkIn, trip.checkOut);
  const q = quote(listing.price, nights);
  const tripError = validateBooking({ ...trip, maxGuests: listing.maxGuests, busy });

  const schema = useMemo(() => z.object({
    fullName: z.string().trim().min(2, tv("nameMin")).max(80, tv("max")),
    email: z.string().trim().min(1, tv("required")).email(tv("email")),
    phone: z.string().trim().max(32, tv("max")).refine((v) => !v || /^[+\d][\d\s()-]{5,}$/.test(v), tv("phone")).optional(),
    message: z.string().max(1000, tv("max")).optional(),
  }), [tv]);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { fullName: profile.full_name ?? "", email: profile.email ?? "", phone: profile.phone ?? "", message: "" } });

  // Keep the draft fresh while the user edits the trip in checkout.
  useEffect(() => { draftStore.set({ listingId: listing.id, slug: listing.slug, ...trip, savedAt: Date.now() }); }, [trip, listing.id, listing.slug]);

  const next = async () => {
    if (step === 0 && tripError) return toast.error(tb(tripError, { max: listing.maxGuests }));
    if (step === 1 && !(await form.trigger())) return;
    setStep((s) => Math.min(2, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirm = async () => {
    if (submitting) return; // prevent duplicate submissions (server is idempotent too)
    setSubmitting(true);
    const v = form.getValues();
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: listing.id, checkIn: trip.checkIn, checkOut: trip.checkOut, guests: trip.guests, fullName: v.fullName, email: v.email, phone: v.phone || null, message: v.message || null, idempotencyKey: idem.current }),
      });
      const json = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = { AUTH_REQUIRED: t("errAuth"), DATES_UNAVAILABLE: tb("errUnavailable"), INVALID_DATES: tb("errOrder"), INVALID_GUESTS: tb("errGuests", { max: listing.maxGuests }) };
        toast.error(map[json.error] ?? t("errGeneric"));
        if (json.error === "AUTH_REQUIRED") router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        if (json.error === "DATES_UNAVAILABLE") setStep(0);
        setSubmitting(false);
        return;
      }
      draftStore.set(null);
      router.replace(`/trips/${json.reservation.reference}`);
    } catch {
      toast.error(t("errGeneric"));
      setSubmitting(false);
    }
  };

  const steps = [t("step1"), t("step2"), t("step3")];
  const money = (n: number) => formatMoney(n, locale);
  const fmt = (d: string) => formatDate(d, locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-[1120px] px-5 pb-24 pt-8 md:px-10">
      <div className="flex items-center gap-3">
        <Link href={`/rooms/${listing.slug}`} aria-label={tl("back")} className="grid h-9 w-9 place-items-center rounded-full hover:bg-canvas-soft"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-[26px] font-semibold md:text-[32px]">{t("title")}</h1>
      </div>

      {/* Progress */}
      <ol className="mt-8 grid grid-cols-3 gap-2" aria-label={t("stepOf", { n: step + 1 })}>
        {steps.map((s, i) => (
          <li key={s} className="min-w-0">
            <div className="relative h-1 overflow-hidden rounded-full bg-line">
              <motion.div className="absolute inset-y-0 left-0 bg-ink" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} />
            </div>
            <p className={cn("mt-2 flex items-center gap-1.5 truncate text-xs font-semibold sm:text-sm", i <= step ? "text-ink" : "text-ink-muted")} aria-current={i === step ? "step" : undefined}>
              {i < step ? <Check className="h-4 w-4 shrink-0 text-[#008A05]" /> : <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px]">{i + 1}</span>}
              <span className="truncate">{s}</span>
            </p>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_420px]">
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
              {step === 0 && (
                <section>
                  <h2 className="text-[22px] font-semibold">{t("yourTrip")}</h2>
                  <div className="mt-6 divide-y divide-line">
                    <div className="flex items-start justify-between gap-4 pb-5">
                      <div><p className="font-semibold">{t("dates")}</p><p className="text-ink-muted">{fmt(trip.checkIn)} → {fmt(trip.checkOut)}</p><p className="text-sm text-ink-muted">{tb("nights", { count: nights })}</p></div>
                      <button type="button" className="font-semibold underline" onClick={() => setEdit("dates")}>{t("edit")}</button>
                    </div>
                    <div className="flex items-start justify-between gap-4 py-5">
                      <div><p className="font-semibold">{t("guests")}</p><p className="text-ink-muted">{ts("guests", { count: trip.guests })}</p></div>
                      <button type="button" className="font-semibold underline" onClick={() => setEdit("guests")}>{t("edit")}</button>
                    </div>
                  </div>
                  {tripError && <p role="alert" className="mt-2 text-sm text-[#C13515]">{tb(tripError, { max: listing.maxGuests })}</p>}
                  <div className="mt-8"><BudgetCalculator nightly={listing.price} lockedNightly nights={nights || 1} people={trip.guests} maxPeople={listing.maxGuests} compact /></div>
                </section>
              )}
              {step === 1 && (
                <section>
                  <h2 className="text-[22px] font-semibold">{t("step2")}</h2>
                  <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); next(); }} noValidate>
                    <Field label={t("fullName")} autoComplete="name" error={form.formState.errors.fullName?.message} {...form.register("fullName")} />
                    <Field label={t("email")} type="email" autoComplete="email" error={form.formState.errors.email?.message} {...form.register("email")} />
                    <Field label={t("phone")} type="tel" autoComplete="tel" error={form.formState.errors.phone?.message} {...form.register("phone")} />
                    <TextArea label={t("message")} hint={t("messageHint")} maxLength={1000} error={form.formState.errors.message?.message} {...form.register("message")} />
                  </form>
                </section>
              )}
              {step === 2 && (
                <section>
                  <h2 className="text-[22px] font-semibold">{t("step3")}</h2>
                  <dl className="mt-6 space-y-4 text-[15px]">
                    <div><dt className="font-semibold">{t("dates")}</dt><dd className="text-ink-muted">{fmt(trip.checkIn)} → {fmt(trip.checkOut)}</dd></div>
                    <div><dt className="font-semibold">{t("guests")}</dt><dd className="text-ink-muted">{ts("guests", { count: trip.guests })}</dd></div>
                    <div><dt className="font-semibold">{t("fullName")}</dt><dd className="text-ink-muted">{form.getValues("fullName")} · {form.getValues("email")}{form.getValues("phone") ? ` · ${form.getValues("phone")}` : ""}</dd></div>
                    {form.getValues("message") && <div><dt className="font-semibold">{t("message")}</dt><dd className="whitespace-pre-line text-ink-muted">{form.getValues("message")}</dd></div>}
                  </dl>
                  <div className="mt-8 flex gap-3 rounded-xl border border-line bg-canvas-soft p-4 text-sm">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><p>{t("disclaimer")}</p>
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
            {step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={submitting}>{t("back")}</Button> : <span />}
            {step < 2 ? (
              <Button variant="dark" size="lg" onClick={next}>{t("next")}</Button>
            ) : (
              <Button size="lg" onClick={confirm} loading={submitting} className="min-w-[220px]">{t("confirm")}</Button>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-xl2 border border-line p-6">
            <div className="flex gap-4 border-b border-line pb-6">
              <SmartImage src={listing.images[0]?.url ?? ""} alt={tr(listing.title, locale)} width={124} height={106} className="h-[106px] w-[124px] shrink-0 rounded-xl" />
              <div className="min-w-0">
                <p className="font-semibold leading-snug">{tr(listing.title, locale)}</p>
                <p className="text-sm text-ink-muted">{tr_(listing.region)}</p>
                <p className="mt-1 flex items-center gap-1 text-sm"><Star className="h-3 w-3 fill-ink" />{formatNumber(listing.rating, locale, 2)}</p>
              </div>
            </div>
            <h3 className="pt-6 text-[22px] font-semibold">{t("priceDetails")}</h3>
            <dl className="mt-4 space-y-3 text-[15px]">
              <div className="flex justify-between"><dt>{tb("nightsLine", { price: money(listing.price), count: nights })}</dt><dd><AnimatedNumber value={q.subtotal} format={money} /></dd></div>
              <div className="flex justify-between"><dt>{tb("serviceFee")}</dt><dd><AnimatedNumber value={q.serviceFee} format={money} /></dd></div>
              <div className="flex justify-between border-t border-line pt-4 font-semibold"><dt>{tb("total")} (AZN)</dt><dd><AnimatedNumber value={q.total} format={money} /></dd></div>
            </dl>
            <p className="mt-4 text-xs text-ink-muted">{tb("noCharge")}</p>
          </div>
        </aside>
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit === "dates" ? t("dates") : t("guests")} closeLabel={tn("close")} size={edit === "dates" ? "lg" : "sm"}>
        <div className="p-6">
          {edit === "dates" ? (
            <RangeCalendar checkIn={trip.checkIn} checkOut={trip.checkOut} busy={busy} onChange={(a, b) => { if (a && b) { setTrip({ ...trip, checkIn: a, checkOut: b }); setEdit(null); } else if (a) setTrip({ ...trip, checkIn: a, checkOut: "" }); }} />
          ) : (
            <div className="flex items-center justify-between"><span className="font-semibold">{t("guests")}</span><Counter value={trip.guests} min={1} max={listing.maxGuests} onChange={(n) => setTrip({ ...trip, guests: n })} decLabel={ts("decrease")} incLabel={ts("increase")} /></div>
          )}
        </div>
      </Modal>
    </div>
  );
}
