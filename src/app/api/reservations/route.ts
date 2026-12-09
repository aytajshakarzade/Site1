import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";

const Body = z.object({
  listingId: z.string().uuid(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.number().int().min(1).max(50),
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(32).optional().nullable(),
  message: z.string().trim().max(1000).optional().nullable(),
  idempotencyKey: z.string().uuid(),
});

const KNOWN = ["AUTH_REQUIRED", "LISTING_UNAVAILABLE", "INVALID_DATES", "INVALID_GUESTS", "DATES_UNAVAILABLE", "INVALID_GUEST_INFO", "STAY_TOO_LONG"];

/**
 * Creates a demo reservation. Authentication is enforced here (401) AND inside the database function
 * (auth.uid() check + EXECUTE revoked from anon). Price is never accepted from the client.
 */
export async function POST(req: Request) {
  const sb = await getServerSupabase();
  if (!sb) return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 503 });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const b = parsed.data;

  const { data, error } = await sb.rpc("create_reservation", {
    p_listing_id: b.listingId,
    p_check_in: b.checkIn,
    p_check_out: b.checkOut,
    p_guests: b.guests,
    p_guest_name: b.fullName,
    p_guest_email: b.email,
    p_guest_phone: b.phone ?? null,
    p_message: b.message ?? null,
    p_idempotency_key: b.idempotencyKey,
  });
  if (error) {
    const code = KNOWN.find((k) => error.message.includes(k)) ?? "UNKNOWN";
    return NextResponse.json({ error: code }, { status: code === "AUTH_REQUIRED" ? 401 : code === "DATES_UNAVAILABLE" ? 409 : 422 });
  }
  return NextResponse.json({ reservation: data }, { status: 201 });
}
