"use client";
import { LayoutGrid, Castle, Building2, MountainSnow, Flower, House, Waves, Tractor, Mountain, Tent, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { CATEGORIES, type Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  all: LayoutGrid, villas: Castle, apartments: Building2, cabins: MountainSnow, garden: Flower, tiny: House, pools: Waves, countryside: Tractor, views: Mountain, aframe: Tent,
};

export function CategoryBar({ value, onChange, layoutId = "cat" }: { value: Category; onChange: (c: Category) => void; layoutId?: string }) {
  const t = useTranslations("categories");
  return (
    <div className="no-scrollbar -mx-5 flex gap-8 overflow-x-auto px-5 md:mx-0 md:gap-10 md:px-0" role="tablist">
      {CATEGORIES.map((c) => {
        const Icon = CATEGORY_ICONS[c];
        const active = value === c;
        return (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(c)}
            className={cn("group relative flex shrink-0 flex-col items-center gap-2 pb-3 pt-2 text-xs font-semibold transition-colors", active ? "text-ink" : "text-ink-muted hover:text-ink")}
          >
            <Icon className={cn("h-6 w-6 transition-transform duration-200 group-hover:-translate-y-0.5", active ? "opacity-100" : "opacity-70 group-hover:opacity-100")} strokeWidth={1.6} aria-hidden />
            <span className="whitespace-nowrap">{t(c)}</span>
            {active ? <motion.span layoutId={layoutId} className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} /> : <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-line opacity-0 transition group-hover:opacity-100" />}
          </button>
        );
      })}
    </div>
  );
}
