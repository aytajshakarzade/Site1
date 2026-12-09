import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getListings } from "@/lib/data";
import { CompareView } from "@/components/listing/CompareView";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("compareTitle") };
}
export default async function ComparePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CompareView listings={await getListings()} />;
}
