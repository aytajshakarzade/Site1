"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { AMENITIES, LISTING_TYPES, REGIONS } from "@/lib/types";

type Result = { ok: true; id?: string } | { ok: false; error: string };
const l10n = z.object({ az: z.string().trim().min(1).max(2000), en: z.string().trim().min(1).max(2000), ru: z.string().trim().min(1).max(2000) });

const ListingInput = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().regex(/^[a-z0-9-]{3,80}$/),
  title: l10n,
  description: l10n,
  region: z.enum(REGIONS),
  type: z.enum(LISTING_TYPES),
  price: z.number().positive().max(100000),
  maxGuests: z.number().int().min(1).max(50),
  bedrooms: z.number().int().min(0).max(50),
  beds: z.number().int().min(1).max(100),
  bathrooms: z.number().int().min(0).max(50),
  rating: z.number().min(0).max(5),
  hostName: z.string().trim().min(1).max(80),
  hostAvatar: z.string().url().startsWith("https://").or(z.literal("")),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  wifiMbps: z.number().int().min(0).max(2000),
  hasDesk: z.boolean(),
  quietScore: z.number().int().min(1).max(5),
  amenities: z.array(z.enum(AMENITIES)),
  images: z.array(z.string().url().startsWith("https://")).min(3).max(20),
});
export type ListingInputT = z.infer<typeof ListingInput>;

const revalidateAll = () => revalidatePath("/", "layout");

export async function saveListing(input: ListingInputT): Promise<Result> {
  const a = await requireAdmin();
  if (!a.ok) return { ok: false, error: a.reason };
  const p = ListingInput.safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID_INPUT" };
  const v = p.data;
  const row = {
    slug: v.slug, title: v.title, description: v.description, region: v.region, type: v.type, price_per_night: v.price,
    max_guests: v.maxGuests, bedrooms: v.bedrooms, beds: v.beds, bathrooms: v.bathrooms, rating: v.rating,
    host_name: v.hostName, host_avatar: v.hostAvatar || null, is_active: v.isActive, is_featured: v.isFeatured,
    wifi_mbps: v.wifiMbps, has_desk: v.hasDesk, quiet_score: v.quietScore,
  };
  const res = v.id ? await a.sb.from("listings").update(row).eq("id", v.id).select("id").single() : await a.sb.from("listings").insert(row).select("id").single();
  if (res.error) return { ok: false, error: res.error.code === "23505" ? "SLUG_TAKEN" : res.error.message };
  const id = res.data.id as string;
  // Replace images and amenities.
  const d1 = await a.sb.from("listing_images").delete().eq("listing_id", id);
  if (d1.error) return { ok: false, error: d1.error.message };
  const i1 = await a.sb.from("listing_images").insert(v.images.map((url, position) => ({ listing_id: id, url, position, alt: v.title })));
  if (i1.error) return { ok: false, error: i1.error.message };
  const d2 = await a.sb.from("listing_amenities").delete().eq("listing_id", id);
  if (d2.error) return { ok: false, error: d2.error.message };
  if (v.amenities.length) {
    const i2 = await a.sb.from("listing_amenities").insert(v.amenities.map((amenity_code) => ({ listing_id: id, amenity_code })));
    if (i2.error) return { ok: false, error: i2.error.message };
  }
  revalidateAll();
  return { ok: true, id };
}

export async function setListingActive(id: string, active: boolean): Promise<Result> {
  const a = await requireAdmin();
  if (!a.ok) return { ok: false, error: a.reason };
  const { error } = await a.sb.from("listings").update({ is_active: active }).eq("id", z.string().uuid().parse(id));
  if (error) return { ok: false, error: error.message };
  revalidateAll();
  return { ok: true };
}

export async function deleteListing(id: string): Promise<Result> {
  const a = await requireAdmin();
  if (!a.ok) return { ok: false, error: a.reason };
  const { error } = await a.sb.from("listings").delete().eq("id", z.string().uuid().parse(id));
  if (error) return { ok: false, error: error.code === "23503" ? "HAS_RESERVATIONS" : error.message };
  revalidateAll();
  return { ok: true };
}

export async function setReservationStatus(id: string, status: "confirmed" | "cancelled"): Promise<Result> {
  const a = await requireAdmin();
  if (!a.ok) return { ok: false, error: a.reason };
  if (!["confirmed", "cancelled"].includes(status)) return { ok: false, error: "INVALID_INPUT" };
  const { error } = await a.sb.from("reservations").update({ status }).eq("id", z.string().uuid().parse(id));
  if (error) return { ok: false, error: error.code === "23P01" ? "DATES_UNAVAILABLE" : error.message };
  revalidateAll();
  return { ok: true };
}

export async function deleteTripPlan(id: string): Promise<Result> {
  const a = await requireAdmin();
  if (!a.ok) return { ok: false, error: a.reason };
  const { error } = await a.sb.from("trip_plans").delete().eq("id", z.string().uuid().parse(id));
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteReview(id: string): Promise<Result> {
  const a = await requireAdmin();
  if (!a.ok) return { ok: false, error: a.reason };
  const { error } = await a.sb.from("reviews").delete().eq("id", z.string().uuid().parse(id));
  if (error) return { ok: false, error: error.message };
  revalidateAll();
  return { ok: true };
}
