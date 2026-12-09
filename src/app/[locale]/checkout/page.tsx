import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getBusyRanges, getListingBySlug } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CheckoutFlow } from "@/components/booking/CheckoutFlow";
import { DraftRestorer } from "@/components/booking/DraftRestorer";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("checkoutTitle") };
}

export default async function CheckoutPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("auth");
  if (!isSupabaseConfigured) return <p className="mx-auto max-w-xl px-5 py-24 text-center text-lg">{t("notConfigured")}</p>;

  const self = `/${locale}/checkout?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`;
  const { user, profile } = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(self)}`); // server-side gate

  if (!sp.listing || !sp.checkIn || !sp.checkOut) return <DraftRestorer />;
  const listing = await getListingBySlug(sp.listing);
  if (!listing) return <DraftRestorer />;
  const busy = await getBusyRanges(listing.id);
  return (
    <CheckoutFlow
      listing={listing}
      busy={busy}
      initial={{ checkIn: sp.checkIn, checkOut: sp.checkOut, guests: Math.max(1, Math.min(listing.maxGuests, Number(sp.guests) || 1)) }}
      profile={{ full_name: profile?.full_name ?? (user.user_metadata?.full_name as string) ?? null, email: profile?.email ?? user.email ?? null, phone: profile?.phone ?? null }}
    />
  );
}
