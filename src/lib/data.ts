import "server-only";
import { cache } from "react";
import { CATALOG } from "./catalog";
import { getServerSupabase } from "./supabase/server";
import type { Amenity, Listing, ListingTag, ListingType, Region } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export const LISTING_SELECT =
  "*, listing_images(url, alt, position), listing_amenities(amenity_code), reviews(id, author_name, author_avatar, rating, comment, created_at)";

export function mapListing(r: Row): Listing {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    region: r.region as Region,
    type: r.type as ListingType,
    price: Number(r.price_per_night),
    maxGuests: r.max_guests,
    bedrooms: r.bedrooms,
    beds: r.beds,
    bathrooms: r.bathrooms,
    amenities: (r.listing_amenities ?? []).map((a: Row) => a.amenity_code as Amenity),
    tags: (r.tags ?? []) as ListingTag[],
    images: [...(r.listing_images ?? [])].sort((a: Row, b: Row) => a.position - b.position).map((i: Row) => ({ url: i.url, alt: i.alt ?? {} })),
    hostName: r.host_name,
    hostAvatar: r.host_avatar ?? "",
    hostBio: r.host_bio ?? {},
    hostSince: r.host_since ?? 2020,
    rating: Number(r.rating),
    reviews: [...(r.reviews ?? [])]
      .sort((a: Row, b: Row) => (a.created_at < b.created_at ? 1 : -1))
      .map((v: Row) => ({ id: v.id, author: v.author_name, avatar: v.author_avatar ?? "", rating: v.rating, date: v.created_at, comment: v.comment })),
    isFeatured: r.is_featured,
    isActive: r.is_active,
    wifiMbps: r.wifi_mbps ?? 0,
    hasDesk: !!r.has_desk,
    quietScore: r.quiet_score ?? 3,
  };
}

export const getListings = cache(async (): Promise<Listing[]> => {
  const sb = await getServerSupabase();
  if (!sb) return CATALOG.filter((l) => l.isActive);
  const { data, error } = await sb.from("listings").select(LISTING_SELECT).eq("is_active", true).order("created_at");
  if (error?.code === "PGRST205") return CATALOG.filter((listing) => listing.isActive);
  // With restricted Data API grants, there are no listings visible to this visitor.
  if (error?.code === "42501") return [];
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapListing);
});

export const getListingBySlug = cache(async (slug: string): Promise<Listing | null> => {
  const sb = await getServerSupabase();
  if (!sb) return CATALOG.find((l) => l.slug === slug && l.isActive) ?? null;
  const { data, error } = await sb.from("listings").select(LISTING_SELECT).eq("slug", slug).eq("is_active", true).maybeSingle();
  if (error?.code === "PGRST205") return CATALOG.find((listing) => listing.slug === slug && listing.isActive) ?? null;
  return data ? mapListing(data) : null;
});

export type BusyRange = { listing_id: string; check_in: string; check_out: string };
export const getBusyRanges = cache(async (listingId?: string): Promise<BusyRange[]> => {
  const sb = await getServerSupabase();
  if (!sb) return [];
  const { data } = await sb.rpc("listing_busy_ranges", { p_listing_id: listingId ?? null });
  return (data ?? []) as BusyRange[];
});
