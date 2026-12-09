import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AccountTabs } from "@/components/account/AccountTabs";

export default async function AccountLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  if (!isSupabaseConfigured) return <p className="mx-auto max-w-xl px-5 py-24 text-center text-lg">{(await getTranslations("auth"))("notConfigured")}</p>;
  const { user } = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/account`);
  return (
    <div className="mx-auto max-w-[1120px] px-5 py-10 md:px-10">
      <h1 className="text-[32px] font-semibold">{t("title")}</h1>
      <AccountTabs />
      <div className="pt-8">{children}</div>
    </div>
  );
}
