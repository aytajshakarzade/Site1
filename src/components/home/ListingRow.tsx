"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Link } from "@/i18n/navigation";
import { ListingCard } from "@/components/listing/ListingCard";
import type { Listing } from "@/lib/types";

export function ListingRow({ title, subtitle, listings, href }: { title: string; subtitle?: string; listings: Listing[]; href: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations("home");
  const tc = useTranslations("card");
  if (!listings.length) return null;
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className="mx-auto max-w-page px-5 pt-14 md:px-10 xl:px-20">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold">{title}</h2>
          {subtitle && <p className="text-ink-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href={href} className="mr-2 text-sm font-semibold underline underline-offset-4">{t("showAll")}</Link>
          <button type="button" onClick={() => scroll(-1)} aria-label={tc("prev")} className="hidden h-8 w-8 place-items-center rounded-full border border-line hover:shadow-search md:grid"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => scroll(1)} aria-label={tc("next")} className="hidden h-8 w-8 place-items-center rounded-full border border-line hover:shadow-search md:grid"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
        {listings.map((l, i) => (
          <div key={l.id} className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[30%] xl:w-[23.5%]">
            <ListingCard listing={l} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
