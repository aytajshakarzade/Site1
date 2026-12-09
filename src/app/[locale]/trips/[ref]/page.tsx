import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Info } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getServerSupabase } from "@/lib/supabase/server";
import { mapListing, LISTING_SELECT } from "@/lib/data";
import { formatDate, formatMoney, tr } from "@/lib/utils";
import { SmartImage } from "@/components/ui/SmartImage";
import { SuccessCelebration } from "@/components/booking/SuccessCelebration";
import { Buta } from "@/components/brand/Buta";

export default async function TripPage({ params }: { params: Promise<{ locale: string; ref: string }> }) {
  const { locale, ref } = await params;
  setRequestLocale(locale);
  const sb = await getServerSupabase();
  if (!sb) notFound();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect(`/${locale}/login?next=/${locale}/trips/${ref}`);
  // RLS guarantees a user can only read their own reservation.
  const { data: r } = await sb.from("reservations").select(`*, listing:listings(${LISTING_SELECT})`).eq("reference", ref).maybeSingle();
  if (!r) notFound();
  const l = mapListing(r.listing);
  const [t, tb, ts, tst] = await Promise.all([getTranslations("checkout"), getTranslations("booking"), getTranslations("search"), getTranslations("status")]);
  const fmt = (d: string) => formatDate(d, locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="relative mx-auto max-w-2xl px-5 py-12 text-center">
      <Buta className="pointer-events-none absolute -left-40 top-0 hidden w-64 -rotate-12 text-brand/15 md:block" />
      <Buta mirror className="pointer-events-none absolute -right-40 top-0 hidden w-64 rotate-12 text-brand/15 md:block" />
      <div className="flex justify-center"><SuccessCelebration /></div>
      <h1 className="mt-6 text-[28px] font-semibold leading-tight">{t("successTitle")}</h1>
      <p className="mt-3 text-ink-muted">{t("reference")}: <span className="rounded-md bg-canvas-soft px-2 py-1 font-mono font-semibold text-ink">{r.reference}</span></p>
      <div className="mt-8 overflow-hidden rounded-xl2 border border-line text-left shadow-card">
        <SmartImage src={l.images[0]?.url ?? ""} alt={tr(l.title, locale)} width={800} height={360} className="h-48 w-full" />
        <dl className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2"><dt className="text-sm text-ink-muted">{tr(l.title, locale)}</dt><dd className="text-lg font-semibold">{fmt(r.check_in)} → {fmt(r.check_out)}</dd></div>
          <div><dt className="text-sm text-ink-muted">{t("guests")}</dt><dd className="font-semibold">{ts("guests", { count: r.guests })}</dd></div>
          <div><dt className="text-sm text-ink-muted">{tb("nights", { count: r.nights })}</dt><dd className="font-semibold">{formatMoney(Number(r.subtotal), locale)}</dd></div>
          <div><dt className="text-sm text-ink-muted">{tb("serviceFee")}</dt><dd className="font-semibold">{formatMoney(Number(r.service_fee), locale)}</dd></div>
          <div><dt className="text-sm text-ink-muted">{tb("total")}</dt><dd className="text-lg font-bold">{formatMoney(Number(r.total), locale)}</dd></div>
          <div><dt className="text-sm text-ink-muted">{t("status")}</dt><dd className="font-semibold">{tst(r.status)}</dd></div>
        </dl>
      </div>
      <p className="mt-6 flex items-start gap-2 text-left text-sm text-ink-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{t("disclaimer")}</p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/account/reservations" className="rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("goReservations")}</Link>
        <Link href="/" className="rounded-lg border border-ink px-6 py-3 font-semibold">{t("goHome")}</Link>
      </div>
    </div>
  );
}
