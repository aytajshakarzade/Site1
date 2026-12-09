// Project: ykxxxtykctobskjhrrlk. The URL and anon key are public by design (protected by RLS).
const projectUrl = "https://ykxxxtykctobskjhrrlk.supabase.co";
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || projectUrl;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  (SUPABASE_URL === projectUrl ? "sb_publishable_O0cUseCxmQgeMqtbmpwNvg_HZ6TwAC8" : "");
/** Demo mode: no Supabase configured → catalogue is read from src/lib/catalog.ts, auth/booking are disabled with a clear notice. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

