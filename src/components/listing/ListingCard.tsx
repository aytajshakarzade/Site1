"use client";
import { Star } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Listing } from "@/lib/types";
import { formatMoney, formatNumber, tr } from "@/lib/utils";
import { ImageCarousel } from "./ImageCarousel";
import { FavoriteButton } from "./FavoriteButton";
import { CompareToggle } from "./CompareToggle";

export function ListingCard({ listing: l, index = 0, priority, query }: { listing: Listing; index?: number; priority?: boolean; query?: string }) {
  const locale = useLocale();
  const t = useTranslations("card");
  const tr_ = useTranslations("regions");
  const tt = useTranslations("types");
  const title = tr(l.title, locale);
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: Math.min(index, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="group/card relative"
    >
      <Link href={`/rooms/${l.slug}${query ? `?${query}` : ""}`} className="block rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
        <div className="relative transition-transform duration-300 group-hover/card:-translate-y-0.5">
          <ImageCarousel images={l.images} title={title} priority={priority} sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, (max-width:1280px) 33vw, 25vw" />
          {l.isFeatured && <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold shadow-sm">{t("guestFavorite")}</span>}
        </div>
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-x-2 text-[15px]">
          <h3 className="truncate font-semibold">{title}</h3>
          <p className="flex items-center gap-1" aria-label={t("rating", { rating: l.rating })}><Star className="h-3.5 w-3.5 fill-ink" aria-hidden />{formatNumber(l.rating, locale, 2)}</p>
          <p className="col-span-2 truncate text-ink-muted">{tr_(l.region)} · {tt(l.type)}</p>
          <p className="col-span-2 truncate text-ink-muted">{t("upTo", { count: l.maxGuests })}</p>
          <p className="col-span-2 mt-1.5"><span className="font-semibold">{formatMoney(l.price, locale)}</span> <span>{t("night")}</span></p>
        </div>
      </Link>
      <div className="absolute right-2 top-2 z-[2]"><FavoriteButton id={l.id} /></div>
      <CompareOverlay id={l.id} />
    </motion.article>
  );
}

function CompareOverlay({ id }: { id: string }) {
  return (
    <div className="absolute left-0 right-0 top-0 z-[2] aspect-[20/19] pointer-events-none">
      <div className="pointer-events-auto absolute bottom-3 right-3"><CompareToggle id={id} /></div>
    </div>
  );
}
