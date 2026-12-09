import type { Amenity, Category, Listing, ListingType, Region, SearchFilters } from "./types";
import { AMENITIES, CATEGORIES, LISTING_TYPES, REGIONS } from "./types";
import { rangesOverlap } from "./utils";

export function matchesCategory(l: Listing, c?: Category) {
  switch (c) {
    case "villas": return l.type === "villa";
    case "apartments": return l.type === "apartment";
    case "cabins": return l.type === "chalet" || l.type === "forest";
    case "garden": return l.type === "garden";
    case "tiny": return l.type === "tiny";
    case "aframe": return l.type === "aframe";
    case "pools": return l.amenities.includes("pool");
    case "countryside": return l.tags.includes("countryside");
    case "views": return l.tags.includes("views") || l.amenities.includes("mountain_view");
    default: return true;
  }
}

type Busy = { listing_id: string; check_in: string; check_out: string }[];

/** All filters combine with AND. */
export function filterListings(all: Listing[], f: SearchFilters, busy: Busy = []) {
  const out = all.filter((l) => {
    if (!l.isActive) return false;
    if (f.region && l.region !== f.region) return false;
    if (f.guests && l.maxGuests < f.guests) return false;
    if (f.minPrice != null && l.price < f.minPrice) return false;
    if (f.maxPrice != null && l.price > f.maxPrice) return false;
    if (f.types?.length && !f.types.includes(l.type)) return false;
    if (f.amenities?.length && !f.amenities.every((a) => l.amenities.includes(a))) return false;
    if (f.minRating && l.rating < f.minRating) return false;
    if (!matchesCategory(l, f.category)) return false;
    if (f.checkIn && f.checkOut && f.checkOut > f.checkIn) {
      if (busy.some((b) => b.listing_id === l.id && rangesOverlap(f.checkIn!, f.checkOut!, b.check_in, b.check_out))) return false;
    }
    return true;
  });
  switch (f.sort) {
    case "price_asc": return out.sort((a, b) => a.price - b.price);
    case "price_desc": return out.sort((a, b) => b.price - a.price);
    case "rating": return out.sort((a, b) => b.rating - a.rating);
    default: return out.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.rating - a.rating);
  }
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const list = (v: string | string[] | undefined) => (one(v) ?? "").split(",").filter(Boolean);
const num = (v: string | string[] | undefined) => {
  const n = Number(one(v));
  return Number.isFinite(n) && one(v) !== undefined && one(v) !== "" ? n : undefined;
};
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function parseFilters(p: Params): SearchFilters {
  const region = one(p.region);
  const category = one(p.category);
  const sort = one(p.sort);
  return {
    region: (REGIONS as readonly string[]).includes(region ?? "") ? (region as Region) : undefined,
    guests: num(p.guests) && num(p.guests)! > 0 ? Math.min(50, Math.floor(num(p.guests)!)) : undefined,
    minPrice: num(p.minPrice),
    maxPrice: num(p.maxPrice),
    types: list(p.types).filter((t): t is ListingType => (LISTING_TYPES as readonly string[]).includes(t)),
    amenities: list(p.amenities).filter((a): a is Amenity => (AMENITIES as readonly string[]).includes(a)),
    minRating: num(p.minRating),
    category: (CATEGORIES as readonly string[]).includes(category ?? "") ? (category as Category) : undefined,
    checkIn: isDate(one(p.checkIn)) ? one(p.checkIn) : undefined,
    checkOut: isDate(one(p.checkOut)) ? one(p.checkOut) : undefined,
    sort: (["recommended", "price_asc", "price_desc", "rating"] as const).find((s) => s === sort) ?? "recommended",
  };
}

export function filtersToQuery(f: SearchFilters) {
  const q = new URLSearchParams();
  if (f.region) q.set("region", f.region);
  if (f.guests) q.set("guests", String(f.guests));
  if (f.minPrice != null) q.set("minPrice", String(f.minPrice));
  if (f.maxPrice != null) q.set("maxPrice", String(f.maxPrice));
  if (f.types?.length) q.set("types", f.types.join(","));
  if (f.amenities?.length) q.set("amenities", f.amenities.join(","));
  if (f.minRating) q.set("minRating", String(f.minRating));
  if (f.category && f.category !== "all") q.set("category", f.category);
  if (f.checkIn) q.set("checkIn", f.checkIn);
  if (f.checkOut) q.set("checkOut", f.checkOut);
  if (f.sort && f.sort !== "recommended") q.set("sort", f.sort);
  return q.toString();
}
