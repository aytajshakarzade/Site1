export const LOCALES = ["az", "en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export type L10n = Record<Locale, string>;

export const REGIONS = ["baku", "quba", "qabala", "sheki", "shamakhi", "lankaran"] as const;
export type Region = (typeof REGIONS)[number];

export const LISTING_TYPES = ["villa", "apartment", "chalet", "aframe", "garden", "tiny", "forest"] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const AMENITIES = [
  "wifi",
  "parking",
  "pool",
  "kitchen",
  "ac",
  "workspace",
  "mountain_view",
  "garden",
  "balcony",
  "bbq",
  "fireplace",
] as const;
export type Amenity = (typeof AMENITIES)[number];

export const CATEGORIES = [
  "all",
  "villas",
  "apartments",
  "cabins",
  "garden",
  "tiny",
  "pools",
  "countryside",
  "views",
  "aframe",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type ListingTag = "countryside" | "views" | "family" | "weekend";

export interface ListingImage {
  url: string;
  alt: L10n;
}

export interface Review {
  id: string;
  author: string;
  avatar: string;
  rating: number;
  date: string; // ISO
  comment: L10n;
}

export interface Listing {
  id: string;
  slug: string;
  title: L10n;
  description: L10n;
  region: Region;
  type: ListingType;
  price: number; // AZN per night
  maxGuests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenities: Amenity[];
  tags: ListingTag[];
  images: ListingImage[];
  hostName: string;
  hostAvatar: string;
  hostBio: L10n;
  hostSince: number;
  rating: number;
  reviews: Review[];
  isFeatured: boolean;
  isActive: boolean;
  /** Fictional "work from here" metrics */
  wifiMbps: number;
  hasDesk: boolean;
  quietScore: number; // 1..5
}

export interface SearchFilters {
  region?: Region;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  types?: ListingType[];
  amenities?: Amenity[];
  minRating?: number;
  category?: Category;
  checkIn?: string;
  checkOut?: string;
  sort?: "recommended" | "price_asc" | "price_desc" | "rating";
}
