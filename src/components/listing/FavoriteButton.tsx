"use client";
import { Heart } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import { useFavorites } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({ id, variant = "overlay", className }: { id: string; variant?: "overlay" | "inline"; className?: string }) {
  const t = useTranslations("card");
  const tl = useTranslations("listing");
  const { has, toggle } = useFavorites();
  const on = has(id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); }}
      aria-pressed={on}
      aria-label={on ? t("unsave") : t("save")}
      className={cn(variant === "overlay" ? "grid h-9 w-9 place-items-center" : "inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold underline-offset-4 hover:bg-canvas-soft hover:underline", className)}
    >
      <span className="relative">
        <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }} className="block">
          <Heart className={cn(variant === "overlay" ? "h-6 w-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" : "h-4 w-4", on ? "fill-brand stroke-brand" : variant === "overlay" ? "fill-black/40 stroke-white" : "")} strokeWidth={2} />
        </motion.span>
        <AnimatePresence>
          {on && (
            <motion.span initial={{ scale: 0.6, opacity: 0.7 }} animate={{ scale: 2.2, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="pointer-events-none absolute inset-0 rounded-full border-2 border-brand" />
          )}
        </AnimatePresence>
      </span>
      {variant === "inline" && <span>{on ? tl("saved") : tl("save")}</span>}
    </motion.button>
  );
}
