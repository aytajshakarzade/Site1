import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { ListingsTable, type AdminListingRow } from "@/components/admin/ListingsTable";

export default async function AdminListings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const { data } = await a.sb.from("listings").select("id, slug, title, region, type, price_per_night, max_guests, is_active, is_featured, rating, listing_images(url, position)").order("created_at");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: AdminListingRow[] = (data ?? []).map((r: any) => ({
    id: r.id, slug: r.slug, title: r.title, region: r.region, type: r.type, price: Number(r.price_per_night), maxGuests: r.max_guests, isActive: r.is_active, isFeatured: r.is_featured, rating: Number(r.rating),
    image: [...(r.listing_images ?? [])].sort((x: { position: number }, y: { position: number }) => x.position - y.position)[0]?.url ?? "",
  }));
  return <ListingsTable rows={rows} />;
}
