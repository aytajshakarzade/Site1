/**
 * Seeds a Supabase project using the service-role key (server-side only, never shipped to the browser).
 * Usage: SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... npm run db:seed
 * Alternative: paste supabase/seed.sql into the Supabase SQL editor.
 */
import { createClient } from "@supabase/supabase-js";
import { CATALOG } from "../src/lib/catalog";
import { AMENITY_NAMES } from "../src/lib/amenity-names";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
const db = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  const must = <T,>(r: { error: unknown; data?: T }) => { if (r.error) throw r.error; return r.data; };
  must(await db.from("amenities").upsert(Object.entries(AMENITY_NAMES).map(([code, name]) => ({ code, name }))));
  for (const l of CATALOG) {
    must(await db.from("listings").upsert({
      id: l.id, slug: l.slug, title: l.title, description: l.description, region: l.region, type: l.type,
      price_per_night: l.price, max_guests: l.maxGuests, bedrooms: l.bedrooms, beds: l.beds, bathrooms: l.bathrooms,
      tags: l.tags, host_name: l.hostName, host_avatar: l.hostAvatar, host_bio: l.hostBio, host_since: l.hostSince,
      rating: l.rating, is_featured: l.isFeatured, is_active: l.isActive, wifi_mbps: l.wifiMbps, has_desk: l.hasDesk, quiet_score: l.quietScore,
    }));
    must(await db.from("listing_images").delete().eq("listing_id", l.id));
    must(await db.from("listing_images").insert(l.images.map((img, position) => ({ listing_id: l.id, url: img.url, alt: img.alt, position }))));
    must(await db.from("listing_amenities").delete().eq("listing_id", l.id));
    must(await db.from("listing_amenities").insert(l.amenities.map((a) => ({ listing_id: l.id, amenity_code: a }))));
    must(await db.from("reviews").upsert(l.reviews.map((r) => ({ id: r.id, listing_id: l.id, author_name: r.author, author_avatar: r.avatar, rating: r.rating, comment: r.comment, created_at: r.date }))));
    console.log("✓", l.slug);
  }
  console.log(`Seeded ${CATALOG.length} listings.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
