"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { LANGS, useSwitchLocale } from "@/components/layout/LanguageModal";
import { Button } from "@/components/ui/Button";
import { useLocale } from "next-intl";
import { cn } from "@/lib/utils";

export function SettingsPanel() {
  const t = useTranslations("account");
  const ta = useTranslations("auth");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const { user, signOut } = useAuth();
  const { switchTo } = useSwitchLocale();
  const [sending, setSending] = useState(false);
  const isEmail = user?.app_metadata?.provider === "email";
  const send = async () => {
    if (!user?.email) return;
    setSending(true);
    await getBrowserSupabase()?.auth.resetPasswordForEmail(user.email, { redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/reset-password` });
    setSending(false);
    toast.success(ta("resetSent"));
  };
  return (
    <div className="max-w-2xl divide-y divide-line">
      <section className="py-6">
        <h2 className="font-semibold">{t("settingsLanguage")}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {LANGS.map((l) => <button key={l.code} type="button" onClick={() => switchTo(l.code)} aria-pressed={l.code === locale} className={cn("rounded-full border px-4 py-2 text-sm", l.code === locale ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{l.label}</button>)}
        </div>
      </section>
      {isEmail && (
        <section className="flex items-center justify-between gap-4 py-6">
          <div><h2 className="font-semibold">{t("settingsPassword")}</h2><p className="text-sm text-ink-muted">{t("settingsPasswordHint")}</p></div>
          <Button variant="secondary" onClick={send} loading={sending}>{t("sendLink")}</Button>
        </section>
      )}
      <section className="flex items-center justify-between gap-4 py-6">
        <p className="text-sm text-ink-muted">{t("dangerHint")}</p>
        <Button variant="secondary" onClick={async () => { await signOut(); window.location.href = `/${locale}`; }}>{tn("logout")}</Button>
      </section>
    </div>
  );
}
