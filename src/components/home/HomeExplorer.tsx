"use client";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { CategoryBar } from "./CategoryBar";
import { ListingCard } from "@/components/listing/ListingCard";
import { matchesCategory } from "@/lib/search";
import type { Category, Listing } from "@/lib/types";

export function HomeExplorer({ listings }: { listings: Listing[] }) {
  const [cat, setCat] = useState<Category>("all");
  const t = useTranslations("home");
  const tf = useTranslations("filters");
  const shown = listings.filter((l) => matchesCategory(l, cat));
  return (
    <section className="mx-auto max-w-page px-5 pt-10 md:px-10 xl:px-20" aria-labelledby="explore-h">
      <div className="sticky top-20 z-30 -mx-5 border-b border-line bg-white/95 px-5 backdrop-blur md:-mx-10 md:px-10 xl:-mx-20 xl:px-20">
        <CategoryBar value={cat} onChange={setCat} layoutId="home-cat" />
      </div>
      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <h2 id="explore-h" className="text-[22px] font-semibold">{t("explore")}</h2>
          <motion.p key={shown.length} animate={{ opacity: [0.4, 1] }} className="text-ink-muted">{tf("results", { count: shown.length })}</motion.p>
        </div>
        <Link href={cat === "all" ? "/search" : `/search?category=${cat}`} className="shrink-0 text-sm font-semibold underline underline-offset-4">{t("showAll")}</Link>
      </div>
      <motion.div layout className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5">
        <AnimatePresence mode="popLayout">
          {shown.map((l, i) => (
            <motion.div key={l.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
              <ListingCard listing={l} index={i} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
