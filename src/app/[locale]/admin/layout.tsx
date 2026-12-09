import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("adminTitle") };
}

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const a = await requireAdmin();
  if (!a.ok && a.reason === "anon") redirect(`/${locale}/login?next=/${locale}/admin`);
  if (!a.ok)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-5 py-24 text-center">
        <ShieldAlert className="h-12 w-12 text-brand" />
        <h1 className="mt-4 text-xl font-semibold">{a.reason === "not_configured" ? (await getTranslations("auth"))("notConfigured") : t("forbidden")}</h1>
        <Link href="/" className="mt-6 rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("back")}</Link>
      </div>
    );
  return (
    <div className="fixed inset-0 z-[45] overflow-y-auto bg-canvas-soft md:flex">
      <AdminSidebar />
      <div className="min-w-0 flex-1 p-4 md:p-8">{children}</div>
    </div>
  );
}
