"use client";
import { useTranslations } from "next-intl";
import { useRouter as useNextRouter } from "next/navigation";
import { AuthPanel, type AuthMode } from "./AuthPanel";
import { useAuth } from "@/components/providers/AuthProvider";

export function AuthPage({ mode, next, booking }: { mode: AuthMode; next: string; booking: boolean }) {
  const t = useTranslations("auth");
  const tb = useTranslations("booking");
  const router = useNextRouter();
  const { refresh } = useAuth();
  return (
    <div className="mx-auto max-w-[568px] px-5 py-10">
      <div className="overflow-hidden rounded-xl2 border border-line shadow-card">
        <h1 className="border-b border-line py-5 text-center text-base font-semibold">{mode === "signup" ? t("signupTitle") : t("loginTitle")}</h1>
        <AuthPanel mode={mode} next={next} message={booking ? tb("authMessage") : undefined} onSuccess={async () => { await refresh(); router.push(next); router.refresh(); }} />
      </div>
    </div>
  );
}
