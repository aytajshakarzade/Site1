/* eslint-disable @next/next/no-img-element */
"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

/**
 * Real Supabase Google OAuth redirect. `next` is a locale-prefixed path the callback returns to.
 * Put Google's official "G" mark (from Google's sign-in branding guidelines) at /public/google-g.svg;
 * if the file is missing the button still renders with its text label.
 */
export function GoogleButton({ next }: { next: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [loading, setLoading] = useState(false);
  const [showMark, setShowMark] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setShowMark(true);
    img.src = "/google-g.svg";
  }, []);
  const go = async () => {
    const sb = getBrowserSupabase();
    if (!sb) return toast.error(t("notConfigured"));
    setLoading(true);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next || `/${locale}`)}&locale=${locale}`;
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo, queryParams: { prompt: "select_account" } } });
    if (error) {
      setLoading(false);
      toast.error(t("errOAuth"));
    }
  };
  return (
    <Button type="button" variant="secondary" size="lg" className="w-full font-medium" loading={loading} onClick={go}>
      {showMark && <img src="/google-g.svg" alt="" width={18} height={18} />}
      {t("google")}
    </Button>
  );
}
