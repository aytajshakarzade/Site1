import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getListings } from "@/lib/data";
import { PlansView } from "@/components/features/PlansView";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("plansTitle") };
}
export default async function PlansPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PlansView listings={await getListings()} />;
}
