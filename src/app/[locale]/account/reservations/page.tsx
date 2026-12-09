import { setRequestLocale } from "next-intl/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { ReservationsList, type ResRow } from "@/components/account/ReservationsList";
import { tr } from "@/lib/utils";

export default async function MyReservationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sb = await getServerSupabase();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  // Explicit user filter + RLS: users only ever see their own reservations.
  const { data } = await sb
    .from("reservations")
    .select("id, reference, check_in, check_out, guests, total, status, listing:listings(slug, title, listing_images(url, position))")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: ResRow[] = (data ?? []).map((r: any) => ({
    id: r.id, reference: r.reference, check_in: r.check_in, check_out: r.check_out, guests: r.guests, total: Number(r.total), status: r.status,
    listing_title: tr(r.listing?.title, locale), listing_slug: r.listing?.slug ?? "",
    image: [...(r.listing?.listing_images ?? [])].sort((a: { position: number }, b: { position: number }) => a.position - b.position)[0]?.url ?? "",
  }));
  return <ReservationsList rows={rows} />;
}
