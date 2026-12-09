"use client";
import { Heart } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/components/providers/AuthProvider";
import { ListingCard } from "./ListingCard";
import type { Listing } from "@/lib/types";

export function FavoritesView({ listings }: { listings: Listing[] }) {
  const t = useTranslations("favorites");
  const { ids } = useFavorites();
  const { user } = useAuth();
  const items = ids.map((id) => listings.find((l) => l.id === id)).filter(Boolean) as Listing[];
  return (
    <div className="mx-auto max-w-page px-5 py-10 md:px-10 xl:px-20">
      <h1 className="text-[32px] font-semibold">{t("title")}</h1>
      <p className="mt-1 text-sm text-ink-muted">{user ? t("syncedNote") : t("localNote")}</p>
      {items.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-10 max-w-md">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand"><Heart className="h-6 w-6" /></span>
          <h2 className="mt-5 text-[22px] font-semibold">{t("empty")}</h2>
          <p className="mt-1 text-ink-muted">{t("emptyHint")}</p>
          <Link href="/search" className="mt-6 inline-flex rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("explore")}</Link>
        </motion.div>
      ) : (
        <motion.div layout className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {items.map((l, i) => (
              <motion.div key={l.id} layout exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.25 }}>
                <ListingCard listing={l} index={i} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
