import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

/** OAuth (Google) + email-confirmation + password-recovery callback. Exchanges the code for a session cookie. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const locale = ["az", "en", "ru"].includes(url.searchParams.get("locale") ?? "") ? url.searchParams.get("locale")! : request.cookies.get("NEXT_LOCALE")?.value ?? "az";
  const next = safeNext(url.searchParams.get("next"), `/${locale}`);
  const oauthError = url.searchParams.get("error");
  if (oauthError || !code) {
    return NextResponse.redirect(new URL(`/${locale}/login?error=oauth&next=${encodeURIComponent(next)}`, url.origin));
  }
  const sb = await getServerSupabase();
  if (!sb) return NextResponse.redirect(new URL(`/${locale}`, url.origin));
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL(`/${locale}/login?error=oauth&next=${encodeURIComponent(next)}`, url.origin));
  return NextResponse.redirect(new URL(next, url.origin));
}
