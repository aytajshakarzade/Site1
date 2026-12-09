import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { ReservationsTable, type AdminRes } from "@/components/admin/ReservationsTable";
import { tr } from "@/lib/utils";

export default async function AdminReservations({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const { data } = await a.sb.from("reservations").select("*, listing:listings(title)").order("created_at", { ascending: false });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: AdminRes[] = (data ?? []).map((r: any) => ({ ...r, listing: tr(r.listing?.title, locale), subtotal: Number(r.subtotal), service_fee: Number(r.service_fee), total: Number(r.total) }));
  return <ReservationsTable rows={rows} />;
}
