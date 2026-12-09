"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SmartImage } from "@/components/ui/SmartImage";
import type { ListingImage } from "@/lib/types";
import { cn, tr } from "@/lib/utils";

export function ImageCarousel({ images, title, sizes, priority, className }: { images: ListingImage[]; title: string; sizes: string; priority?: boolean; className?: string }) {
  const t = useTranslations("card");
  const locale = useLocale();
  const shown = images.slice(0, 5);
  const [i, setI] = useState(0);
  const go = (n: number, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setI((n + shown.length) % shown.length);
  };
  return (
    <div className={cn("group/carousel relative aspect-[20/19] overflow-hidden rounded-card", className)} aria-roledescription="carousel">
      <motion.div
        className="flex h-full"
        animate={{ x: `-${i * 100}%` }}
        transition={{ type: "spring", stiffness: 300, damping: 34 }}
        drag={shown.length > 1 ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.25}
        onDragEnd={(_, info) => {
          if (info.offset.x < -50) go(i + 1);
          else if (info.offset.x > 50) go(i - 1);
        }}
      >
        {shown.map((img, k) => (
          <div key={k} className="relative h-full w-full shrink-0" aria-label={t("photo", { n: k + 1, total: shown.length })} role="group">
            <SmartImage
              src={img.url}
              alt={`${title} — ${tr(img.alt, locale)}`}
              fill
              sizes={sizes}
              priority={priority && k === 0}
              loading={priority && k === 0 ? undefined : "lazy"}
              draggable={false}
              className="h-full w-full transition-transform duration-700 ease-out group-hover/card:scale-[1.04]"
            />
          </div>
        ))}
      </motion.div>
      {shown.length > 1 && (
        <>
          <button type="button" onClick={(e) => go(i - 1, e)} aria-label={t("prev")} className={cn("absolute left-3 top-1/2 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition hover:scale-105 hover:bg-white focus-visible:opacity-100 group-hover/carousel:opacity-100 md:grid", i === 0 && "md:hidden")}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={(e) => go(i + 1, e)} aria-label={t("next")} className={cn("absolute right-3 top-1/2 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition hover:scale-105 hover:bg-white focus-visible:opacity-100 group-hover/carousel:opacity-100 md:grid", i === shown.length - 1 && "md:hidden")}>
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {shown.map((_, k) => (
              <motion.span key={k} animate={{ scale: k === i ? 1.15 : 1, opacity: k === i ? 1 : 0.6 }} className="h-1.5 w-1.5 rounded-full bg-white shadow" />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
