"use client";
import { Check, Plus } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useCompare } from "@/hooks/useCompare";
import { cn } from "@/lib/utils";

export function CompareToggle({ id, variant = "overlay" }: { id: string; variant?: "overlay" | "inline" }) {
  const t = useTranslations("card");
  const { has, toggle } = useCompare();
  const on = has(id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); }}
      aria-pressed={on}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full text-xs font-semibold transition",
        variant === "overlay" ? "h-7 bg-white/95 px-2.5 text-ink shadow-sm hover:bg-white" : "px-2 py-1.5 text-sm underline-offset-4 hover:bg-canvas-soft hover:underline",
        on && variant === "overlay" && "bg-ink text-white hover:bg-ink",
      )}
    >
      {on ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
      {on ? t("comparing") : t("compare")}
    </motion.button>
  );
}
