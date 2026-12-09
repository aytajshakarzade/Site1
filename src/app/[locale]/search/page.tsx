import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getBusyRanges, getListings } from "@/lib/data";
import { parseFilters } from "@/lib/search";
import { SearchResults } from "@/components/search/SearchResults";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("searchTitle") };
}

export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const [listings, busy] = await Promise.all([getListings(), getBusyRanges()]);
  return (
    <div className="pb-10">
      <SearchResults listings={listings} initial={filters} busy={busy} />
    </div>
  );
}
