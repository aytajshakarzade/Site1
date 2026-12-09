import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default async function ResetPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  return (
    <div className="mx-auto max-w-[568px] px-5 py-10">
      <div className="overflow-hidden rounded-xl2 border border-line shadow-card">
        <h1 className="border-b border-line py-5 text-center text-base font-semibold">{t("resetTitle")}</h1>
        <ResetPasswordForm />
      </div>
    </div>
  );
}
