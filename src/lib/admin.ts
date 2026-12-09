import "server-only";
import { getServerSupabase } from "./supabase/server";

/** Server-side admin gate. RLS (is_admin()) is the final authority; this avoids rendering admin UI to non-admins. */
export async function requireAdmin() {
  const sb = await getServerSupabase();
  if (!sb) return { ok: false as const, reason: "not_configured" as const };
  const { data } = await sb.auth.getUser();
  if (!data.user) return { ok: false as const, reason: "anon" as const };
  const { data: p } = await sb.from("profiles").select("role, full_name, email, avatar_url").eq("id", data.user.id).maybeSingle();
  if (p?.role !== "admin") return { ok: false as const, reason: "forbidden" as const };
  return { ok: true as const, sb, user: data.user, profile: p };
}
