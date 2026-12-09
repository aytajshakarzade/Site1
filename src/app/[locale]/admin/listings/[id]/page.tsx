import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { LISTING_SELECT, mapListing } from "@/lib/data";
import { ListingForm } from "@/components/admin/ListingForm";

export default async function EditListing({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const { data } = await a.sb.from("listings").select(LISTING_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const l = mapListing(data);
  return (
    <ListingForm
      initial={{
        id: l.id, slug: l.slug, title: { az: l.title.az, en: l.title.en, ru: l.title.ru }, description: { az: l.description.az, en: l.description.en, ru: l.description.ru },
        region: l.region, type: l.type, price: l.price, maxGuests: l.maxGuests, bedrooms: l.bedrooms, beds: l.beds, bathrooms: l.bathrooms, rating: l.rating,
        hostName: l.hostName, hostAvatar: l.hostAvatar, isActive: l.isActive, isFeatured: l.isFeatured, amenities: l.amenities, images: l.images.map((i) => i.url), wifiMbps: l.wifiMbps, hasDesk: l.hasDesk, quietScore: l.quietScore,
      }}
    />
  );
}
