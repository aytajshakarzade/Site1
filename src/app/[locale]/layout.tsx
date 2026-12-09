import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/AppProviders";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { CompareBar } from "@/components/listing/CompareBar";
import { Footer } from "@/components/layout/Footer";
import { getListings } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";
import { isSupabaseConfigured, SITE_URL } from "@/lib/supabase/config";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = { themeColor: "#FF385C", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: `%s · Yurd` },
    description: t("description"),
    alternates: { languages: { az: "/az", en: "/en", ru: "/ru" } },
    openGraph: { title: t("title"), description: t("description"), type: "website", locale: { az: "az_AZ", en: "en_GB", ru: "ru_RU" }[locale], siteName: "Yurd" },
    robots: { index: false, follow: false },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [{ profile }, listings, tb] = await Promise.all([getSessionUser(), getListings(), getTranslations("brand")]);
  const mini = listings.map((l) => ({ id: l.id, slug: l.slug, title: l.title, images: l.images.slice(0, 1) }));
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
          <AppProviders initialProfile={profile}>
            {!isSupabaseConfigured && <div className="bg-ink px-4 py-2 text-center text-xs text-white">{tb("demoMode")}</div>}
            <Suspense><Header /></Suspense>
            <main id="main" className="min-h-[60vh]">{children}</main>
            <Suspense><Footer /></Suspense>
            <MobileNav />
            <CompareBar listings={mini} />
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
