"use client";
import { X, Scale } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useCompare } from "@/hooks/useCompare";
import { SmartImage } from "@/components/ui/SmartImage";
import type { Listing } from "@/lib/types";
import { tr } from "@/lib/utils";

type Mini = Pick<Listing, "id" | "slug" | "title" | "images">;

export function CompareBar({ listings }: { listings: Mini[] }) {
  const { ids, remove, clear } = useCompare();
  const t = useTranslations("compare");
  const locale = useLocale();
  const pathname = usePathname();
  const selected = ids.map((id) => listings.find((l) => l.id === id)).filter(Boolean) as Mini[];
  const hidden = pathname.startsWith("/compare") || pathname.startsWith("/admin") || pathname.startsWith("/checkout");
  return (
    <AnimatePresence>
      {selected.length > 0 && !hidden && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl bg-ink p-3 text-white shadow-float md:bottom-6"
          role="region"
          aria-label={t("title")}
        >
          <Scale className="ml-1 hidden h-5 w-5 shrink-0 sm:block" aria-hidden />
          <ul className="flex min-w-0 flex-1 items-center gap-2">
            <AnimatePresence initial={false}>
              {selected.map((l) => (
                <motion.li key={l.id} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="relative">
                  <SmartImage src={l.images[0]?.url ?? ""} alt={tr(l.title, locale)} width={48} height={48} className="h-12 w-12 rounded-lg" />
                  <button type="button" onClick={() => remove(l.id)} aria-label={t("remove", { name: tr(l.title, locale) })} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-ink shadow">
                    <X className="h-3 w-3" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
            <li className="ml-1 hidden text-sm sm:block">{t("bar", { count: selected.length })}</li>
          </ul>
          <button type="button" onClick={clear} className="rounded-lg px-2 py-2 text-sm font-semibold underline-offset-4 hover:underline">{t("clear")}</button>
          <Link href="/compare" className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold transition hover:bg-brand-hover">{t("compare")}</Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
